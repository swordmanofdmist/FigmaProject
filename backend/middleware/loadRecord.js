import mongoose from "mongoose";

// Express runs this once when a route contains the registered ID parameter.
export function loadRecord(Model, field, name) {
  return async (req, res, next, id) => {
    if (!mongoose.isObjectIdOrHexString(id)) return res.status(400).json({
      message: `Invalid ${name.toLowerCase()} ID.`
    });
    req[field] = await Model.findById(id);
    if (!req[field]) return res.status(404).json({
      message: `${name} not found.`
    });
    next();
  };
}
