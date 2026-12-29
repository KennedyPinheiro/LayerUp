import { createClient } from "@supabase/supabase-js";
import { existsSync, readFileSync } from "node:fs";

for (const filename of [".env.local", ".env"]) {
  if (!existsSync(filename)) continue;
  for (const rawLine of readFileSync(filename, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const match = line.match(/^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (!match || process.env[match[1]]) continue;
    let value = match[2].trim();
    if ((value.startsWith("\"") && value.endsWith("\"")) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    process.env[match[1]] = value;
  }
}

const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const adminEmail = process.env.LAYERUP_ADMIN_EMAIL?.trim().toLowerCase();

if (!url || !serviceRoleKey || !adminEmail) {
  console.error("Configure SUPABASE_URL (ou NEXT_PUBLIC_SUPABASE_URL), SUPABASE_SERVICE_ROLE_KEY e LAYERUP_ADMIN_EMAIL.");
  process.exitCode = 1;
} else {
  const supabase = createClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  });

  let page = 1;
  let adminUser;

  while (!adminUser) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) {
      console.error(`Não foi possível consultar os usuários do Auth: ${error.message}`);
      process.exitCode = 1;
      break;
    }

    adminUser = data.users.find((user) => user.email?.trim().toLowerCase() === adminEmail);
    if (adminUser || data.users.length < 1000) break;
    page += 1;
  }

  if (!process.exitCode && !adminUser) {
    console.error("Conta não encontrada. Crie a conta pelo LayerUp e confirme o e-mail antes de executar o seeder.");
    process.exitCode = 1;
  } else if (!process.exitCode && adminUser) {
    const { error } = await supabase.auth.admin.updateUserById(adminUser.id, {
      app_metadata: { ...adminUser.app_metadata, tipo_perfil: "admin" },
    });

    if (error) {
      console.error(`Não foi possível definir o Admin: ${error.message}`);
      process.exitCode = 1;
    } else {
      console.log("Admin LayerUp configurado. Encerre e inicie a sessão dessa conta para atualizar o token.");
    }
  }
}

