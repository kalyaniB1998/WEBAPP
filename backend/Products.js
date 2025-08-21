const mongoose = require("mongoose");

const ProductSchema = mongoose.Schema({
  title: String,
  imageURL: String,
   description: String,
  price: Number,
  rating: Number,
// powerinput:String,
// powerouput:String,
// safetyfeature:String,
// userinterface:String,
// envirmentdesign:String, 
customFields: {
    type: Map,
    of: String
  }  
});

module.exports = mongoose.model("products", ProductSchema);
