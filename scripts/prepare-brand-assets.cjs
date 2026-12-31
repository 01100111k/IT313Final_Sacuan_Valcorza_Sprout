const fs = require("fs");
const path = require("path");

// Use the project's supplied Sprout logo, replacing the original template
// artwork at the standard Android icon and splash asset paths.
const folder = "assets/images";
const source = path.join(folder, "logo.png");
const image = fs.readFileSync(source);

const pngSignature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
if (image.length < 24 || !image.subarray(0, 8).equals(pngSignature)) {
  throw new Error("assets/images/logo.png is not a valid PNG file.");
}

for (const name of ["splash-icon.png", "android-icon-foreground.png"]) {
  fs.writeFileSync(path.join(folder, name), image);
  console.log("Updated " + name + " with the existing Sprout logo.");
}

console.log("Sprout branded assets are ready.");
