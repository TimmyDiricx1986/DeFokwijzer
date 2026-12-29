"use strict";
// Versleutelt een losse HTML-pagina voor /voorstel/. Gebruik: node tools/versleutel.js <pagina.html> [sleutel]
// Zonder sleutel wordt een nieuwe gemaakt. Zet de sleutel nooit in de repository (die is openbaar).
const fs = require("fs"), path = require("path"), c = require("crypto");
const bron = process.argv[2], map = path.dirname(bron);
let h = fs.readFileSync(bron, "utf8");
const css = [...h.matchAll(/<style>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join("\n");
const titel = h.match(/<title>(.*?)<\/title>/)[1];
h = h.match(/<body>([\s\S]*)<\/body>/)[1].replace(/<style>[\s\S]*?<\/style>/g, "")
  .replace(/src="([^":]+\.(jpg|png))"/g, (m, f, e) => `src="data:image/${e === "jpg" ? "jpeg" : e};base64,${fs.readFileSync(path.join(map, f)).toString("base64")}"`);
const key = process.argv[3] ? Buffer.from(process.argv[3], "base64url") : c.randomBytes(32), iv = c.randomBytes(12);
const v = c.createCipheriv("aes-256-gcm", key, iv);
const uit = Buffer.concat([iv, v.update(JSON.stringify({ titel, css, html: h }), "utf8"), v.final(), v.getAuthTag()]);
fs.writeFileSync(path.join(__dirname, "..", "src", "voorstel", "inhoud.bin"), uit);
console.log(key.toString("base64url"));
