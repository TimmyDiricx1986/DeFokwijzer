"use strict";
// Maakt de korte link /voorstel/<naam>. Gebruik: node tools/korte-link.js <naam> <sleutel>
// Zet de naam en de sleutel nooit in de repository (die is openbaar). Een korte naam is te raden.
const fs = require("fs"), path = require("path"), c = require("crypto");
const [naam, sleutel] = process.argv.slice(2), zout = c.randomBytes(16), iv = c.randomBytes(12), rondes = 600000;
const v = c.createCipheriv("aes-256-gcm", c.pbkdf2Sync(naam.toLowerCase(), zout, rondes, 32, "sha256"), iv);
const data = Buffer.concat([v.update(sleutel, "utf8"), v.final(), v.getAuthTag()]);
const b = (x) => x.toString("base64");
fs.writeFileSync(path.join(__dirname, "..", "src", "voorstel", "kort.json"), JSON.stringify({ rondes, zout: b(zout), iv: b(iv), data: b(data) }) + "\n");
