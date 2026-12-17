# Panduan Setup GitHub Actions CI/CD (Tailscale -> Arul-SRV)

Pipeline `.github/workflows/ci-cd.yml` otomatis menjalankan:
1. **CI (`ci`):** `npm ci`, TypeScript typecheck, seluruh test server + client (`npm test`), dan build produksi (`npm run build`).
2. **CD (`deploy` pada push ke `main`):** Terhubung sementara ke jaringan Tailscale Anda lalu menyalin `client/dist/` dan `server/` ke `root@100.121.100.102:/var/www/network-learning-web/` (tanpa menyentuh database `/var/www/network-learning-web/data/zuranet.db`), merestart `zuranet.service`, dan menguji `https://zuranetwork.cc.cd/api/health`.

## Langkah Sekali Saja untuk Mengaktifkan Auto-Deploy

### 1. Tambahkan `tag:ci` di Tailscale Access Controls
Buka [login.tailscale.com/admin/acls](https://login.tailscale.com/admin/acls) dan pastikan blok `tagOwners` memiliki `tag:ci`:

```json
"tagOwners": {
  "tag:ci": ["autogroup:admin"]
}
```

### 2. Buat Tailscale OAuth Client
Buka [login.tailscale.com/admin/settings/oauth](https://login.tailscale.com/admin/settings/oauth):
- Klik **Generate OAuth client**.
- Centang scope **Auth Keys** (Write) dengan tag **`tag:ci`**.
- Salin **Client ID** dan **Client Secret**.

### 3. Tambahkan 3 Secrets di GitHub Repository
Buka `https://github.com/zuraruldev/network-learning-web/settings/secrets/actions` -> **New repository secret**:
1. `TS_OAUTH_CLIENT_ID`: Client ID dari langkah 2.
2. `TS_OAUTH_SECRET`: Client Secret dari langkah 2.
3. `VPS_SSH_KEY`: Isi kunci privat ED25519 deploy (kunci publiknya sudah terpasang di `/root/.ssh/authorized_keys` pada `Arul-SRV`).

Setelah 3 secret ini ditambahkan, setiap `git push origin main` akan otomatis mengetes, mem-build, dan mendeploy ke `https://zuranetwork.cc.cd`.
