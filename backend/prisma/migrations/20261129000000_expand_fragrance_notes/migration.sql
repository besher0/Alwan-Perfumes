-- Expand the fragrance-note catalog without deleting or renaming note IDs used by existing purchases.
INSERT INTO "FragranceNote" ("id","nameAr","sortOrder") VALUES
('wood','الأخشاب',0),
('citrus','الحمضيات',1),
('musk','المسك',2),
('oud','العود',3),
('vanilla','الفانيلا',4),
('jasmine','الياسمين',5),
('lavender','الخزامى',6),
('white-flowers','الزهور البيضاء',7),
('amber','العنبر',8),
('leather','الجلود',9),
('bergamot','البرغموت',10),
('patchouli','الباتشولي',11),
('saffron','الزعفران',12),
('cardamom','الهال',13),
('pear','الكمثرى',14),
('tonka','التونكا',15),
('sandalwood','الصندل',16),
('caramel','الكراميل',17),
('coconut','جوز الهند',18),
('rose','ورد',19)
ON CONFLICT ("id") DO UPDATE
SET "nameAr" = EXCLUDED."nameAr",
    "sortOrder" = EXCLUDED."sortOrder";
