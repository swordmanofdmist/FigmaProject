import { randomUUID } from "node:crypto";
import sharp from "sharp";
import User from "../models/User.js";

export function requirePictureOwner(req, res, next) {
  if (req.profile.id !== req.user.id) return res.status(403).json({ message: "You can only change your own profile picture." });
  next();
}

export async function preparePicture(buffer) {
  if (!Buffer.isBuffer(buffer) || !buffer.length) throw new Error("Choose a JPG, PNG or WebP picture.");
  try {
    const image = sharp(buffer, { limitInputPixels: 60000000 });
    const metadata = await image.metadata();
    if (!["jpeg", "png", "webp"].includes(metadata.format)) throw new Error("Unsupported image");
    // Normalize orientation and size; re-encoding also removes photo metadata.
    const picture = await image.autoOrient().resize(512, 512, { fit: "cover" }).webp({ quality: 85 }).toBuffer();
    return { picture, pictureVersion: randomUUID() };
  } catch {
    throw new Error("This picture could not be opened. Choose a valid JPG, PNG or WebP image.");
  }
}

export async function updatePicture(req, res) {
  let fields;
  try {
    fields = await preparePicture(req.body);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
  await User.updateOne({ _id: req.user._id }, { $set: fields });
  res.json({ pictureVersion: fields.pictureVersion });
}

export async function getPicture(req, res) {
  const user = await User.findById(req.profile._id).select("+picture");
  if (!user?.picture?.length) return res.status(404).json({ message: "No profile picture has been added." });
  res.set("X-Content-Type-Options", "nosniff");
  res.type("image/webp").send(Buffer.from(user.picture));
}
