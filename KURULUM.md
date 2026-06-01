# Baba Hesap Takip - Kurulum Rehberi

## 1. Supabase Veritabanı Kurulumu

1. https://supabase.com adresine git ve ücretsiz hesap aç
2. "New Project" butonuna bas
3. Proje adı: `baba-hesap`, şifre belirle, region: Frankfurt (EU)
4. Proje oluştuktan sonra sol menüden **SQL Editor**'e git
5. Aşağıdaki SQL kodunu yapıştır ve "Run" butonuna bas:

```sql
CREATE TABLE transactions (
    id BIGSERIAL PRIMARY KEY,
    amount NUMERIC(12,2) NOT NULL,
    currency TEXT NOT NULL DEFAULT 'USD',
    description TEXT DEFAULT '',
    type TEXT NOT NULL DEFAULT 'expense',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Herkes okuyabilir" ON transactions FOR SELECT USING (true);
CREATE POLICY "Herkes ekleyebilir" ON transactions FOR INSERT WITH CHECK (true);
CREATE POLICY "Herkes silebilir" ON transactions FOR DELETE USING (true);
```

6. Sol menüden **Settings > API** sayfasına git
7. **Project URL** ve **anon/public key** değerlerini kopyala
8. `supabase-config.js` dosyasını aç ve değerleri yapıştır

## 2. Vercel'e Yükleme

1. https://vercel.com adresine git ve GitHub ile giriş yap
2. GitHub'da yeni bir repo oluştur (örn: `baba-hesap`)
3. Bu klasördeki tüm dosyaları repo'ya yükle
4. Vercel'de "Import Project" > GitHub repo'nu seç
5. Deploy butonuna bas

Site hazır! Adres: `baba-hesap.vercel.app` gibi bir şey olacak.

## 3. iPhone'a Ekleme

1. iPhone'da Safari'yi aç
2. Vercel adresini gir
3. Alt menüden paylaş butonuna (kare + yukarı ok) bas
4. "Ana Ekrana Ekle" seçeneğine bas
5. "Ekle" butonuna bas

Artık ana ekranda "Hesap" ikonu görünecek!
