npm install
npm run server   # API على :3001 (يُنشئ shop.db ويزرع البيانات)
npm run dev      # الواجهة
# الإدارة: افتح /#admin ، المفتاح من ADMIN_KEY (الافتراضي admin123 — غيّره)
# المتابعة: /#track-رقم_الطلب (تتطلب رقم الهاتف). أنواع المنتجات: shop, delivery (نكهة), head (رأس), addon (إضافة)
# تغيير حالة طلب: PATCH /api/orders/:id/status (يتطلب x-admin-key)
# للمزامنة السحابية: TURSO_URL, TURSO_TOKEN, TURSO_SYNC_URL
