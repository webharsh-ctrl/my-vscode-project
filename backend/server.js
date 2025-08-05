const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const app = express();

app.use(cors());
app.use(express.json());

const ConnectDB = async () => {
  try {
    await mongoose.connect("mongodb://localhost:27017/user");
    console.log("connected");
  } catch (e) {
    console.log(e);
  }
};

ConnectDB();

// Schema and Model
const userSchema = new mongoose.Schema({
  username: String,
  email: String,
  password: String,
  cart: [
    {
      productId: String,
      quantity: Number,
      color: String,
      size: String,
      price: Number,
      imageUrl: String,
    },
  ],
});

const User = mongoose.model("User", userSchema);

// ✅ Order Schema & Model
const orderSchema = new mongoose.Schema({
  userId: {
    type: String,
    required: true,
  },
  items: [
    {
      imageUrl: String,
      name: String,
      color: String,
      size: String,
      price: Number,
    },
  ],
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const Order = mongoose.model("Order", orderSchema);

// 📝 REGISTER
app.post("/api/register", async (req, res) => {
  const { username, email, password } = req.body;

  const existing = await User.findOne({ email });
  if (existing)
    return res.status(400).json({ message: "Email already registered" });

  const user = new User({ username, email, password });
  await user.save();

  res.json({ message: "Registered successfully" });
});

// 🔐 LOGIN
app.post("/api/login", async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email });
  if (!user) return res.status(400).json({ message: "User not found" });

  if (user.password !== password)
    return res.status(401).json({ message: "Incorrect password" });

  res.json({
    message: "Login successful",
    username: user.username,
    userId: user._id,
  });
});

// 🛒 Save cart (Protected)
app.post("/api/cart/save", async (req, res) => {
  const { userId, cart } = req.body;

  if (!userId) return res.status(400).json({ message: "User ID missing" });

  try {
    await User.findByIdAndUpdate(userId, { cart });
    res.json({ message: "Cart saved successfully" });
  } catch (err) {
    res.status(500).json({ message: "Failed to save cart" });
  }
});

// 🛒 Get cart (Protected)
app.post("/api/cart", async (req, res) => {
  const { userId } = req.body;

  if (!userId) return res.status(400).json({ message: "User ID missing" });

  try {
    const user = await User.findById(userId);
    res.json({ cart: user.cart || [] });
  } catch (err) {
    res.status(500).json({ message: "Failed to load cart" });
  }
});

// ✅ 🧾 Order Routes

// Save order
app.post("/api/order/place", async (req, res) => {
  const { userId, cart } = req.body;

  try {
    const newOrder = new Order({ userId, items: cart });
    await newOrder.save();
    res.status(200).json({ message: "Order placed successfully" });
  } catch (err) {
    res.status(500).json({ message: "Failed to place order", error: err });
  }
});

// Get user's order history
app.post("/api/order/history", async (req, res) => {
  const { userId } = req.body;

  try {
    const orders = await Order.find({ userId }).sort({ createdAt: -1 });
    res.json({ orders });
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch orders", error: err });
  }
});

// Server start
app.listen(5000, () => {
  console.log("Server running on http://localhost:5000");
});
