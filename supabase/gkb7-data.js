const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');

const env = fs.readFileSync('.env.local', 'utf8');
const url = env.match(/NEXT_PUBLIC_SUPABASE_URL=(.*)/)[1].trim();
const key = env.match(/NEXT_PUBLIC_SUPABASE_ANON_KEY=(.*)/)[1].trim();

const sb = createClient(url, key);

async function syncGkb7() {
  console.log('Updating clinic in Supabase...');
  const { error: errClinic } = await sb.from('clinics').upsert([
    {
      id: '1',
      slug: 'gkb7',
      name_kk: '№7 қалалық клиникалық аурухана',
      name_ru: 'Городская клиническая больница №7',
      address: 'Алматы қ., «Қалқаман» ықшамауданы, 20',
    }
  ]);
  if (errClinic) console.error('Error clinic:', errClinic);
  else console.log('Clinic updated.');

  console.log('Updating settings in Supabase...');
  const settingsEntries = [
    { key: 'branch_name_kk', value: '№7 қалалық клиникалық аурухана' },
    { key: 'branch_name_ru', value: 'Городская клиническая больница №7' },
    { key: 'print_branch_name_kk', value: '№7 қалалық клиникалық аурухана' },
    { key: 'print_branch_name_ru', value: 'Городская клиническая больница №7' },
    { key: 'print_welcome_kk', value: 'Қош келдіңіз!' },
    { key: 'print_welcome_ru', value: 'Добро пожаловать!' },
    { key: 'print_footer_kk', value: 'Алматы қ., «Қалқаман» ықшамауданы, 20 · Call-орталық: +7 (727) 341-06-66' },
    { key: 'print_footer_ru', value: 'г. Алматы, мкр. Калкаман, 20 · Call-центр: +7 (727) 341-06-66' },
  ];

  for (const s of settingsEntries) {
    await sb.from('settings').upsert({ clinic_id: '1', key: s.key, value: s.value });
  }
  console.log('Settings updated in Supabase.');
}

syncGkb7().catch(console.error);
