import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { Company } from '../models/Company.js';
import { Role } from '../models/Role.js';
import { CompanyMember } from '../models/CompanyMember.js';
import { TaskState } from '../models/TaskState.js';
import { DEFAULT_ROLE_PERMISSIONS } from '../utils/permissions.js';
import { slugify } from '../utils/slug.js';

const upsertUser = async ({ name, email, password, platformRole, mustChangePassword = false }) => {
  const normalized = email.toLowerCase().trim();
  let user = await User.findOne({ email: normalized });
  if (user) {
    // If the account still uses the well-known seed password, force a change.
    const usingSeedPassword = await bcrypt.compare(password, user.passwordHash);
    if (usingSeedPassword && !user.mustChangePassword) {
      user.mustChangePassword = true;
      await user.save();
      console.log(`Flagged ${user.email} to change its seed password on next login`);
    }
    return { user, created: false };
  }
  const passwordHash = await bcrypt.hash(password, 10);
  user = await User.create({
    name,
    email: normalized,
    passwordHash,
    platformRole,
    isActive: true,
    mustChangePassword,
  });
  return { user, created: true };
};

const defaultStates = (companyId) => [
  { companyId, name: 'To Do', key: 'todo', color: '#64748b', order: 0, isDefault: true, isTerminal: false },
  { companyId, name: 'In Progress', key: 'in_progress', color: '#3b82f6', order: 1, isDefault: false, isTerminal: false },
  { companyId, name: 'In Review', key: 'in_review', color: '#f59e0b', order: 2, isDefault: false, isTerminal: false },
  { companyId, name: 'Done', key: 'done', color: '#10b981', order: 3, isDefault: false, isTerminal: true },
];

const ensureCompanyDefaults = async (companyId) => {
  const roleDefs = [
    { name: 'Owner', slug: 'owner', permissions: DEFAULT_ROLE_PERMISSIONS.owner, isSystem: true },
    { name: 'Admin', slug: 'admin', permissions: DEFAULT_ROLE_PERMISSIONS.admin, isSystem: true },
    { name: 'Member', slug: 'member', permissions: DEFAULT_ROLE_PERMISSIONS.member, isSystem: true },
  ];
  for (const r of roleDefs) {
    await Role.updateOne({ companyId, slug: r.slug }, { $setOnInsert: { companyId, ...r } }, { upsert: true });
  }
  const count = await TaskState.countDocuments({ companyId });
  if (count === 0) await TaskState.insertMany(defaultStates(companyId));
  return Role.find({ companyId });
};

const run = async () => {
  // Seeding creates accounts with known credentials; never allow it in production.
  if (env.nodeEnv === 'production') {
    throw new Error('Refusing to run the seed script with NODE_ENV=production.');
  }
  await connectDB();

  const sa = await upsertUser({
    name: env.seed.superAdminName,
    email: env.seed.superAdminEmail,
    password: env.seed.superAdminPassword,
    platformRole: 'SUPER_ADMIN',
    mustChangePassword: true,
  });
  console.log(`${sa.created ? 'Created' : 'Found'} super admin: ${sa.user.email}`);

  if (env.seed.demoCompanyName && env.seed.companyOwnerEmail) {
    const slug = slugify(env.seed.demoCompanySlug || env.seed.demoCompanyName);
    let company = await Company.findOne({ slug });
    if (!company) {
      company = await Company.create({
        name: env.seed.demoCompanyName,
        slug,
        status: 'ACTIVE',
        limits: { maxUsers: env.seed.demoCompanyMaxUsers, maxProjects: env.seed.demoCompanyMaxProjects },
        createdBy: sa.user._id,
      });
      console.log(`Created demo company: ${company.name} (${company.slug})`);
    } else {
      console.log(`Found demo company: ${company.name} (${company.slug})`);
    }

    const roles = await ensureCompanyDefaults(company._id);
    const ownerRole = roles.find((r) => r.slug === 'owner');

    const owner = await upsertUser({
      name: env.seed.companyOwnerName,
      email: env.seed.companyOwnerEmail,
      password: env.seed.companyOwnerPassword,
      platformRole: 'USER',
      mustChangePassword: true,
    });
    console.log(`${owner.created ? 'Created' : 'Found'} company owner user: ${owner.user.email}`);

    const existing = await CompanyMember.findOne({ companyId: company._id, userId: owner.user._id });
    if (!existing) {
      await CompanyMember.create({
        companyId: company._id,
        userId: owner.user._id,
        roleId: ownerRole._id,
        status: 'ACTIVE',
        isOwner: true,
        invitedBy: sa.user._id,
        joinedAt: new Date(),
      });
      console.log('Created company owner membership');
    } else {
      console.log('Found company owner membership');
    }
  } else {
    console.log('Demo company seed skipped (missing SEED_DEMO_COMPANY_NAME or SEED_COMPANY_OWNER_EMAIL)');
  }

  await mongoose.disconnect();
  console.log('Seed complete');
};

run().catch(async (err) => {
  console.error('Seed failed:', err);
  try { await mongoose.disconnect(); } catch {}
  process.exit(1);
});
