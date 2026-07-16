import fs from "fs";
import Papa from "papaparse";
import { chromium } from "playwright";

function getCoordinates(url) {

    // Dạng 1:
    // .../@15.8970503,108.3029726,...
    let match = url.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);

    if (match) {
        return {
            lat: Number(match[1]),
            lng: Number(match[2])
        };
    }

    // Dạng 2:
    // .../search/15.900188,+108.293533
    match = url.match(/\/search\/(-?\d+\.\d+),\+?(-?\d+\.\d+)/);

    if (match) {
        return {
            lat: Number(match[1]),
            lng: Number(match[2])
        };
    }

    // Dạng 3:
    // ...!3d15.8970503!4d108.3029726
    match = url.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);

    if (match) {
        return {
            lat: Number(match[1]),
            lng: Number(match[2])
        };
    }

    return null;
}

function saveLocations(locations) {
    fs.writeFileSync(
        "./public/locations.json",
        JSON.stringify(locations, null, 2),
        "utf8"
    );
}

const csv = fs.readFileSync("./data/suppliers.csv", "utf8");

const result = Papa.parse(csv, {
    header: true,
    skipEmptyLines: true
});

const excludedStatus = new Set([
    "no plastic",
    "close down"
]);

const rows = result.data.filter(row => {
    const status = (row.status || "").trim();

    return (
        row.google_pin &&
        row.google_pin.trim() !== "" &&
        status === "Active"
    );
});

console.log(`Sau khi lọc còn ${rows.length} dòng Active.`);

console.log(`Đọc được ${rows.length} dòng.`);


const browser = await chromium.launch({
    headless: false
});

const page = await browser.newPage();

const locations = [];

saveLocations(locations);

const failed = [];

for (let i = 0; i < rows.length; i++) {

    const row = rows[i];

    console.log(`\n[${i + 1}/5] ${row.supplier_name}`);

    try {

        await page.goto(row.google_pin, {
            waitUntil: "domcontentloaded",
            timeout: 30000
        });

        await page.waitForTimeout(9000);

        const coordinate = getCoordinates(page.url());

        if (!coordinate) {

            console.log("❌ Không lấy được tọa độ");
            console.log("Google Pin:", row.google_pin);
            console.log("Final URL:", page.url());

            continue;
        }

        locations.push({
            supplier_name: row.supplier_name,
            city: row.city,
            district: row.district,
            address: row.address,
            google_pin: row.google_pin,
            lat: coordinate.lat,
            lng: coordinate.lng
        });

        saveLocations(locations);
        console.log(
            `💾 Đã lưu ${locations.length}/${rows.length} địa điểm`
        );

        console.log(
            `✅ ${row.supplier_name} (${coordinate.lat}, ${coordinate.lng})`
        );

        console.log(
            `✅ ${row.supplier_name} (${coordinate.lat}, ${coordinate.lng})`
        );

    } catch (err) {

        console.log(
            `❌ ${row.supplier_name}: ${err.message}`
        );

        failed.push({
            supplier_name: row.supplier_name,
            google_pin: row.google_pin,
            error: err.message
        });

        fs.writeFileSync(
            "./public/failed.json",
            JSON.stringify(failed, null, 2),
            "utf8"
        );

    }

}

await browser.close();

fs.writeFileSync(
    "./public/locations.json",
    JSON.stringify(locations, null, 2),
    "utf8"
);

console.log(`\nĐã xuất ${locations.length} địa điểm.`);