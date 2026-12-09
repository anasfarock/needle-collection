import { PrismaClient } from '@prisma/client';
import {
  defaultBlocks,
  defaultBanners,
  defaultFaqs,
  defaultContactInfo,
  defaultCategories,
  defaultBankDetails,
  DEFAULT_ADMIN_EMAIL,
  DEFAULT_ADMIN_PASSWORD,
  DEFAULT_ADMIN_NAME,
  hashPassword,
  resolveDatabaseUrl,
} from '../api/index';

resolveDatabaseUrl();
const prisma = new PrismaClient();

async function main() {
  console.log('Seeding Needle Collection database...');

  await prisma.adminUser.upsert({
    where: { email: DEFAULT_ADMIN_EMAIL.toLowerCase() },
    update: {},
    create: {
      email: DEFAULT_ADMIN_EMAIL.toLowerCase(),
      name: DEFAULT_ADMIN_NAME,
      role: 'Owner',
      passwordHash: hashPassword(DEFAULT_ADMIN_PASSWORD),
    },
  });
  console.log(`✔ Seeded admin user: ${DEFAULT_ADMIN_EMAIL}`);

  await prisma.siteContent.upsert({
    where: { id: 'default' },
    update: {},
    create: {
      id: 'default',
      blocks: defaultBlocks as any,
      banners: defaultBanners as any,
      faqs: defaultFaqs as any,
      contactInfo: defaultContactInfo as any,
      categories: defaultCategories as any,
      bankDetails: defaultBankDetails as any,
    },
  });
  console.log('✔ Seeded default site content');
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
