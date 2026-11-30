-- Add new fragrance notes without changing any existing IDs or purchase data.
INSERT INTO "FragranceNote" ("id","nameAr","sortOrder") VALUES
('frankincense','اللبان',20),
('incense','البخور',21),
('vetiver','نجيل الهند',22),
('tobacco','التبغ',23),
('green-apple','التفاح الأخضر',24),
('cinnamon','القرفة',25),
('spices','رائحة التوابل',26),
('moss','رائحة الطحالب',27),
('cashmere','الكشمير',28),
('orange','البرتقال',29),
('white-musk','المسك الأبيض',30),
('cedarwood','خشب الأرز',31),
('aquatic','رائحة الماء',32),
('bitter-almond','اللوز المر',33),
('cherry','الكرز',34),
('coffee','القهوة',35),
('black-tea','الشاي الأسود',36),
('sage','المريمية',37),
('fruity','الفاكهية',38)
ON CONFLICT ("id") DO NOTHING;
