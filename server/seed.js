import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import connectDB from "./config/db.js";
import User from "./models/User.js";
import Category from "./models/Category.js";
import Product from "./models/Product.js";

dotenv.config();

const categoriesData = [
  {
    name: "Robotics kits",
    slug: "robotics-kits",
    description: "Make your ideas move.",
    isActive: true
  },
  {
    name: "Boards & sensors",
    slug: "boards-sensors",
    description: "The brains behind every build.",
    isActive: true
  },
  {
    name: "Electronic components",
    slug: "electronic-components",
    description: "Small parts. Endless potential.",
    isActive: true
  },
  {
    name: "Tools & accessories",
    slug: "tools-accessories",
    description: "Set up your workbench.",
    isActive: true
  }
];

async function seed() {
  await connectDB();

  // 1. Seed Admin & Customer users
  const adminPassword = await bcrypt.hash("Admin@123", 10);
  await User.findOneAndUpdate(
    { email: "admin@voltnest.in" },
    {
      name: "Store Admin",
      email: "admin@voltnest.in",
      password: adminPassword,
      role: "admin",
      isVerified: true,
      status: "active"
    },
    { upsert: true, new: true }
  );

  const customerPassword = await bcrypt.hash("Customer@123", 10);
  await User.findOneAndUpdate(
    { email: "adhul.krishna@gmail.com" },
    {
      name: "Adhul Krishna",
      email: "adhul.krishna@gmail.com",
      password: customerPassword,
      role: "user",
      isVerified: true,
      status: "active",
      addresses: [
        {
          fullName: "Adhul Krishna",
          phone: "+91 98470 11223",
          street: "MG Road",
          city: "Ernakulam",
          state: "Kerala",
          postalCode: "682001",
          country: "India",
          isDefault: true
        },
        {
          fullName: "Adhul Krishna",
          phone: "+91 98470 11223",
          street: "Infopark Phase 2, Kakkanad",
          city: "Ernakulam",
          state: "Kerala",
          postalCode: "682030",
          country: "India",
          isDefault: false
        }
      ]
    },
    { upsert: true, new: true }
  );

  // 2. Seed Categories
  const categoryMap = {};
  for (const cat of categoriesData) {
    const saved = await Category.findOneAndUpdate(
      { slug: cat.slug },
      cat,
      { upsert: true, new: true }
    );
    categoryMap[cat.slug] = saved._id;
  }

  // 3. Seed Products matching the Figma prototype
  const productsData = [
    {
      name: "Electronics starter kit",
      slug: "electronics-starter-kit",
      description:
        "Complete beginner-friendly electronics kit with breadboard, jumper wires, LEDs, resistors, sensors, and microcontroller guide for circuits and coding.",
      price: 1199,
      category: categoryMap["electronic-components"],
      stock: 42,
      brand: "VoltNest",
      sku: "VN-KIT-001",
      images: [
        "https://images.unsplash.com/photo-1553406830-ef2513450d76?auto=format&fit=crop&w=900&q=80"
      ],
      isFeatured: true,
      isActive: true
    },
    {
      name: "Build-a-rover robotics kit",
      slug: "build-a-rover-robotics-kit",
      description:
        "Hands-on 4WD smart rover kit with ultrasonic obstacle avoidance, motor driver board, chassis, and programmable controller.",
      price: 1799,
      category: categoryMap["robotics-kits"],
      stock: 18,
      brand: "VoltNest",
      sku: "VN-ROB-002",
      images: [
        "https://images.unsplash.com/photo-1561557944-6e7860d1a7eb?auto=format&fit=crop&w=900&q=80"
      ],
      isFeatured: true,
      isActive: true
    },
    {
      name: "Sensor discovery set",
      slug: "sensor-discovery-set",
      description:
        "Multi-module sensor pack including temperature, humidity, motion, sound, and light modules ready for Arduino and ESP32 builds.",
      price: 699,
      category: categoryMap["boards-sensors"],
      stock: 5,
      brand: "VoltNest",
      sku: "VN-SEN-011",
      images: [
        "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=900&q=80"
      ],
      isFeatured: true,
      isActive: true
    },
    {
      name: "Breadboard essentials pack",
      slug: "breadboard-essentials-pack",
      description:
        "830-point solderless breadboard paired with male-to-male jumper wires, tactile pushbuttons, and assorted resistors for rapid prototyping.",
      price: 299,
      category: categoryMap["electronic-components"],
      stock: 60,
      brand: "VoltNest",
      sku: "VN-CMP-004",
      images: [
        "https://images.unsplash.com/photo-1608564697071-ddf911d81370?auto=format&fit=crop&w=900&q=80"
      ],
      isFeatured: true,
      isActive: true
    },
    {
      name: "ESP32 Wi-Fi development board",
      slug: "esp32-wifi-development-board",
      description:
        "Dual-core microcontroller board featuring built-in Wi-Fi and Bluetooth connectivity, multiple GPIO pins, and USB programming support.",
      price: 399,
      category: categoryMap["boards-sensors"],
      stock: 68,
      brand: "Espressif",
      sku: "VN-BRD-014",
      images: [
        "https://images.unsplash.com/photo-1555664424-778a1e5e1b48?auto=format&fit=crop&w=900&q=80"
      ],
      isFeatured: false,
      isActive: true
    },
    {
      name: "Raspberry Pi 5 · 8GB",
      slug: "raspberry-pi-5-8gb",
      description:
        "High-performance single-board computer with 8GB LPDDR4X RAM, dual 4K micro-HDMI outputs, PCIe 2.0 interface, and Gigabit Ethernet.",
      price: 8499,
      category: categoryMap["boards-sensors"],
      stock: 12,
      brand: "Raspberry Pi",
      sku: "VN-BRD-005",
      images: [
        "https://images.unsplash.com/photo-1591799264318-7e6ef8ddb7ea?auto=format&fit=crop&w=900&q=80"
      ],
      isFeatured: false,
      isActive: true
    },
    {
      name: "Adjustable soldering station",
      slug: "adjustable-soldering-station",
      description:
        "Precision temperature-controlled soldering station (200°C–480°C) with heat-resistant stand, cleaning sponge, and fine replacement tips.",
      price: 1499,
      category: categoryMap["tools-accessories"],
      stock: 3,
      brand: "VoltNest",
      sku: "VN-TOL-002",
      images: [
        "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=900&q=80"
      ],
      isFeatured: false,
      isActive: true
    },
    {
      name: "Micro servo motor · Pack of 4",
      slug: "micro-servo-motor-pack-of-4",
      description:
        "Compact SG90 9g micro servo motors with 180-degree rotation and mounting horns, ideal for robotic arms, pan-tilt mounts, and walkers.",
      price: 399,
      category: categoryMap["robotics-kits"],
      stock: 25,
      brand: "VoltNest",
      sku: "VN-ROB-009",
      images: [
        "https://images.unsplash.com/photo-1535378917042-10a22c95931a?auto=format&fit=crop&w=900&q=80"
      ],
      isFeatured: false,
      isActive: true
    },
    {
      name: "Connected home IoT starter kit",
      slug: "connected-home-iot-starter-kit",
      description:
        "Build smart home automations with relay modules, Wi-Fi controller, DHT11 climate sensor, and breadboard power supply.",
      price: 1299,
      category: categoryMap["boards-sensors"],
      stock: 20,
      brand: "VoltNest",
      sku: "VN-IOT-007",
      images: [
        "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=900&q=80"
      ],
      isFeatured: false,
      isActive: true
    }
  ];

  for (const prod of productsData) {
    await Product.findOneAndUpdate(
      { slug: prod.slug },
      prod,
      { upsert: true, new: true }
    );
  }

  console.log("Database seeded successfully!");
  console.log("Admin login: admin@voltnest.in / Admin@123");
  console.log("Customer login: adhul.krishna@gmail.com / Customer@123");
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed error:", err);
  process.exit(1);
});
