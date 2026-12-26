const connectDB = require("../config/db");
const env = require("../config/env");
const User = require("../models/User");
const Category = require("../models/Category");

const CATEGORIES = [
  { name: "Electronics", slug: "electronics", icon: "Smartphone", description: "Phones, laptops, tablets, headphones, cameras" },
  { name: "Wallets & IDs", slug: "wallets-ids", icon: "Wallet", description: "Wallets, cards, passports, driver licenses" },
  { name: "Keys", slug: "keys", icon: "Key", description: "House keys, car fobs, office keycards" },
  { name: "Bags & Luggage", slug: "bags-luggage", icon: "Briefcase", description: "Backpacks, suitcases, handbags, purses" },
  { name: "Jewelry & Watches", slug: "jewelry-watches", icon: "Watch", description: "Rings, necklaces, watches, bracelets" },
  { name: "Documents", slug: "documents", icon: "FileText", description: "Notebooks, folders, certificates, mail" },
  { name: "Accessories", slug: "accessories", icon: "Glasses", description: "Glasses, umbrellas, hats, scarves" },
  { name: "Other", slug: "other", icon: "Package", description: "Miscellaneous personal belongings" },
];

async function seed() {
  await connectDB();

  for (const cat of CATEGORIES) {
    await Category.updateOne({ slug: cat.slug }, { $setOnInsert: cat }, { upsert: true });
  }
  console.log(`Seeded ${CATEGORIES.length} default categories.`);

  const adminEmail = env.seedAdmin.email.toLowerCase();
  const existingAdmin = await User.findOne({ email: adminEmail });
  if (!existingAdmin) {
    await User.create({
      name: env.seedAdmin.name,
      email: adminEmail,
      password: env.seedAdmin.password,
      role: "admin",
      isEmailVerified: true,
      isActive: true,
    });
    console.log(`Created admin user: ${adminEmail}`);
    console.log("IMPORTANT: Change the default admin password immediately after first login.");
  } else {
    console.log(`Admin user already exists: ${adminEmail}`);
  }

  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
