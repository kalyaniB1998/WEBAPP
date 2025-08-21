const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const bodyParser = require("body-parser");
const Products = require("./Products");
const Users = require("./Users");
const admins = require("./admins");
const Orders = require("./Orders");
const enquiry = require("./enquiry");
const jwt = require("jsonwebtoken");
const stripe = require("stripe")(
  "sk_test_51KUDBXSE1AGsrDtwPrEyIlUO6MdKE5YUC77sdqUjLmrwjiEXxcGQPtkEDYlKmlaT6Ll0IIfMtBxaRYoWTEfdXYAh00tng8EKHY"
);

const app = express();
const port = process.env.PORT || 8000;
const dotenv = require("dotenv");
dotenv.config();

const PORT = process.env.PORT || 8000;
const MONGO_URI = process.env.MONGO_URI;
const JWT_SECRET = process.env.JWT_SECRET;

// Middlewares
app.use(express.json());
app.use(cors({
  origin: "https://www.grinenergy.in",
  credentials: true,
}));
app.use(bodyParser.json());
// connection url

const connection_url =
  "mongodb+srv://kalyaniambhore98:G-9140K-98@cluster0.qpkiom4.mongodb.net/grin_energy?retryWrites=true&w=majority";

mongoose.connect(connection_url, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
 .then(() => console.log("MongoDB connected"))
  .catch((err) => console.error("MongoDB connection error:", err));



  
app.use("/uploads",express.static('uploads'));
const multer = require('multer');
const path = require("path");
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/'); // folder name
  },
  filename: (req, file, cb) => {
     cb(null, Date.now() + path.extname(file.originalname));
    // cb(null, Date.now() + '-' + file.originalname);
  },
});

const upload = multer({ storage });
     
// API

app.get("/", (req, res) => res.status(200).send("Home Page"));

// add product

// app.post("/products/add",upload.single('imageURL'), (req, res) => {
//   const productDetail = req.body;
//   productDetail.imageURL = req.file ? `/uploads/${req.file.filename}` : "";
   

//   console.log("Product Detail >>>>", productDetail);

//   Products.create(productDetail, (err, data) => {
//     if (err) {
//       res.status(500).send(err.message);
//       console.log(err);
//     } else {
//       res.status(201).send(data);
//     }
//   });
// });


app.post("/products/add", upload.single("image"), async(req, res) => {
  const { title, description, price, rating, ...rest } = req.body;

  const customFields = {};
  for (const key in rest) {
    customFields[key] = rest[key];
  }

  const productDetail = {
    title,
    description,
    price,
    rating,
    customFields,
    imageURL: req.file ? `/uploads/${req.file.filename}` : ""
  };

  Products.create(productDetail, (err, data) => {
    if (err) {
      res.status(500).send(err.message);
    } else {
      res.status(201).send(data);
    }
  });
});




app.get("/products/get", (req, res) => {
  Products.find((err, data) => {
    if (err) {
      res.status(500).send(err);
    } else {
      res.status(200).send(data);
    }
  });
});


// Count products
app.get("/products/count", async (req, res) => {
  try {
    const count = await Products.countDocuments();
    res.status(200).json({ count });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// API for SIGNUP

app.post("/auth/signup", async (req, res) => {
  const { email, password, fullName } = req.body;

  const encrypt_password = await bcrypt.hash(password, 10);

  const userDetail = {
    email: email,
    password: encrypt_password,
    fullName: fullName,
  };

  const user_exist = await Users.findOne({ email: email });

  if (user_exist) {
    res.send({ message: "The Email is already in use !" });
  } else {
    Users.create(userDetail, (err, result) => {
      if (err) {
        res.status(500).send({ message: err.message });
      } else {
        res.send({ message: "User Created Succesfully" });
      }
    });
  }
});


// API for LOGIN
app.post("/auth/login", async (req, res) => {
  const { email, password } = req.body;

  const userDetail = await Users.findOne({ email: email });

  if (userDetail) {
    if (await bcrypt.compare(password, userDetail.password)) {
      res.send(userDetail);
    } else {
      res.send({ error: "invaild Password" });
    }
  } else {
    res.send({ error: "user is not exist" });
  }
});



// APi AdminSignup

app.post("/admins/adminsignup", async (req, res) => {
  const { email, password, adminName } = req.body;

  const encrypt_password = await bcrypt.hash(password, 10);

  const adminsDetail = {
    email: email,
    password: encrypt_password,
    adminName: adminName,
  };

  const admin_exist = await admins.findOne({ email: email });

  if (admin_exist) {
    res.send({ message: "The Email is already in use !" });
  } else {
    admins.create(adminsDetail, (err, result) => {
      if (err) {
        res.status(500).send({ message: err.message });
      } else {
        res.send({ message: "Admin Created Succesfully" });
      }
    });
  }
});




// API Admin
// app.post("/admins/adminslogin", async (req, res) => {
//   const { email, password } = req.body;

//   const adminsDetail =  await admins.findOne({ email: email });

//   if (adminsDetail) {
//     if (await bcrypt.compare(password, adminsDetail.password)) {
//       res.send(adminsDetail);
//     } else {
//       res.send({ error: "invaild Password" });
//     }
//   } else {
//     res.send({ error: "Admin is not exist" });
//   }
// });

app.post("/admins/adminslogin", async (req, res) => {
  const { email, password } = req.body;

  try {
    const adminsDetail = await admins.findOne({ email });

    // If admin not found
    if (!adminsDetail) {
      return res.status(404).json({ error: "Admin does not exist" });
    }

    // Check password
    const isPasswordValid = await bcrypt.compare(password, adminsDetail.password);
    if (!isPasswordValid) {
      return res.status(401).json({ error: "Invalid Password" });
    }

    // Create JWT token
    const token = jwt.sign(
      { id: adminsDetail._id, role: "admin" },
      process.env.JWT_SECRET || "yourSecretKey",  // fallback if env missing
      { expiresIn: "1d" }
    );

    res.json({
      message: "Login successful",
      token,
      admin: {
        id: adminsDetail._id,
        email: adminsDetail.email,
        name: adminsDetail.adminName,
      },
    });
  } catch (err) {
    console.error("Admin Login Error:", err); // log exact error
    res.status(500).json({ error: "Server error during admin login" });
  }
});


// API for PAYMENT

app.post("/payment/create", async (req, res) => {
  const total = req.body.amount;
  console.log("Payment Request recieved for this ruppess", total);

  const payment = await stripe.paymentIntents.create({
    amount: total * 100,
    currency: "inr",
  });

  res.status(201).send({
    clientSecret: payment.client_secret,
  });
});

// API TO add ORDER DETAILS

app.post("/orders/add", (req, res) => {
  const products = req.body.basket;
  const price = req.body.price;
  const email = req.body.email;
  const address = req.body.address;

  const orderDetail = {
    products: products,
    price: price,
    address: address,
    email: email,
  };

  Orders.create(orderDetail, (err, result) => {
    if (err) {
      console.log(err);
    } else {
      console.log("order added to database >> ", result);
    }
  });
});

app.post("/orders/get", (req, res) => {
  const email = req.body.email;

  Orders.find((err, result) => {
    if (err) {
      console.log(err);
    } else {
      const userOrders = result.filter((order) => order.email === email);
      res.send(userOrders);
    }
  });
});

// Delete product by ID
app.delete("/products/delete/:id", async (req, res) => {
  try {
    const deletedProduct = await Products.findByIdAndDelete(req.params.id);
    if (!deletedProduct) return res.status(404).send("Product not found");
    res.status(200).json({ message: "Product deleted", deletedProduct });
  } catch (err) {
    res.status(500).send(err.message);
  }
});
// GET product by ID
app.get("/products/update/:id", async (req, res) => {
  const Updateproducts = await Products.findById(req.params.id);
  if (Updateproducts) {
    res.json(Updateproducts);
  } else {
    res.status(404).json({ message: "Product not found" });
  }
});



// app.get("/products/update/:id", async (req, res) => {
//   const { id } = req.params;

//   // ✅ Step 1: Validate ID format before using it
//   if (!mongoose.Types.ObjectId.isValid(id)) {
//     return res.status(400).json({ message: "Invalid product ID" });
//   }

//   try {
//     // ✅ Step 2: Safely query the DB
//     const updateProduct = await Products.findById(id);

//     if (updateProduct) {
//       res.json(updateProduct);
//     } else {
//       res.status(404).json({ message: "Product not found" });
//     }
//   } catch (error) {
//     console.error("Error fetching product:", error);
//     res.status(500).json({ message: "Server error" });
//   }
// });


app.put("/products/update/:id", upload.single("image"), async (req, res) => {
  try {
    const { title, price, rating } = req.body;

    const updatedData = {
      title,
      price,
      rating,
    };

    if (req.file) {
      updatedData.image = req.file.filename;
    }

    const updatedProduct = await Products.findByIdAndUpdate(
      req.params.id,
      updatedData,
      { new: true }
    );

    if (updatedProduct) {
      res.json({ message: "Product updated", product: updatedProduct });
    } else {
      res.status(404).json({ message: "Product not found" });
    }
  } catch (err) {
    console.error("Error updating product:", err);
    res.status(500).json({ message: "Server error during update" });
  }
});

// Enquiry POST route
app.post("/enquiry/post", async (req, res) => {
    console.log("Received data:", req.body);
  try {
    const newEnquiry = new enquiry(req.body);
    await newEnquiry.save();
    res.status(200).json({ message: "Enquiry submitted successfully" });
  } catch (err) {
   console.error("Error saving enquiry:", err); 
    res.status(500).json({ error: "Failed to save enquiry" });
  }
});

app.get("/enquiry/get", async (req, res) => {
  try {
    const allEnquiries = await enquiry.find().sort({ createdAt: -1 }); // optional: newest first
    res.status(200).json(allEnquiries);
  } catch (err) {
    console.error("Error fetching enquiries:", err);
    res.status(500).json({ error: "Failed to fetch enquiries" });
  }
});

// Get Enquiry Count
app.get("/enquiry/count", async (req, res) => {
  try {
    const count = await enquiry.countDocuments(); // <-- use your enquiry model
    res.json({ count });
  } catch (error) {
    res.status(500).json({ error: "Error fetching enquiries count" });
  }
});

// Get Orders Count
app.get("/orders/count", async (req, res) => {
  try {
    const count = await Orders.countDocuments();
    res.json({ count });
  } catch (error) {
    res.status(500).json({ error: "Error fetching orders count" });
  }
});


app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});

// app.listen(port, () => console.log("listening on the port", port));
