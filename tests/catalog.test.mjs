// tests/catalog.test.mjs
// اختبارات دوال الكتالوج النقية (السعر/الخصم/التوفر/المواصفات/الترتيب/الوسوم/الروابط).
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  productUnitPrice,
  hasRealDiscount,
  discountPercent,
  stockInfo,
  formatPrice,
  productGallery,
  isOptimizableImage,
  productSpecRows,
  getProductAttribute,
  normalizeProductSort,
  normalizeProjectSort,
  collectProjectTags,
  withQuery,
  clampPage,
  pageCount,
  PRODUCT_SORTS,
  PROJECT_SORTS,
} from '../lib/catalog.ts';

test('productUnitPrice يستخدم سعر العرض فقط عند كونه خصماً حقيقياً', () => {
  assert.equal(productUnitPrice({ price: 1000, sale_price: 800 }), 800);
  assert.equal(productUnitPrice({ price: 1000, sale_price: null }), 1000);
  assert.equal(productUnitPrice({ price: 1000, sale_price: 1200 }), 1000);
  assert.equal(productUnitPrice({ price: 1000, sale_price: 1000 }), 1000);
  assert.equal(productUnitPrice({ price: '500', sale_price: '450' }), 450);
  assert.equal(productUnitPrice({}), 0);
});

test('hasRealDiscount و discountPercent يحسبان الخصم بدقة', () => {
  assert.equal(hasRealDiscount({ price: 1000, sale_price: 750 }), true);
  assert.equal(hasRealDiscount({ price: 1000, sale_price: 1000 }), false);
  assert.equal(hasRealDiscount({ price: 0, sale_price: 0 }), false);
  assert.equal(discountPercent({ price: 1000, sale_price: 750 }), 25);
  assert.equal(discountPercent({ price: 1000, sale_price: 990 }), 1);
  assert.equal(discountPercent({ price: 1000, sale_price: 1000 }), 0);
});

test('stockInfo يوضح حالة التوفر', () => {
  assert.deepEqual(stockInfo('in_stock'), { label: 'متوفر', tone: 'success', available: true });
  assert.deepEqual(stockInfo('out_of_stock'), { label: 'غير متوفر حالياً', tone: 'danger', available: false });
  assert.equal(stockInfo('pre_order').available, true);
  assert.equal(stockInfo(undefined).available, true);
});

test('formatPrice ينسّق الأرقام أو يعيد شرطة', () => {
  assert.equal(formatPrice(1500), '1,500');
  assert.equal(formatPrice('2500.5'), '2,500.5');
  assert.equal(formatPrice(null), '—');
  assert.equal(formatPrice(undefined), '—');
});

test('productGallery يجمع الغلاف والمعرض بدون تكرار', () => {
  const gallery = productGallery({
    image_url: 'https://cdn/a.jpg',
    gallery: ['https://cdn/b.jpg', 'https://cdn/a.jpg', ''],
  });
  assert.deepEqual(gallery, ['https://cdn/a.jpg', 'https://cdn/b.jpg']);
  assert.deepEqual(productGallery({}), []);
});

test('isOptimizableImage يفرّق بين روابط Supabase والروابط الخارجية', () => {
  assert.equal(isOptimizableImage('https://abc.supabase.co/storage/v1/object/public/x.jpg'), true);
  assert.equal(isOptimizableImage('/local/image.jpg'), true);
  assert.equal(isOptimizableImage('https://images.unsplash.com/x.jpg'), false);
  assert.equal(isOptimizableImage(null), false);
});

test('getProductAttribute يقرأ أول مفتاح مطابق', () => {
  const product = { attributes: { model: 'A-1', origin: 'Italy' } };
  assert.equal(getProductAttribute(product, 'model'), 'A-1');
  assert.equal(getProductAttribute(product, 'origin'), 'Italy');
  assert.equal(getProductAttribute({}, 'model'), null);
});

test('productSpecRows يبني صفوف المواصفات', () => {
  const rows = productSpecRows({ attributes: { power: '1.5 HP', flow: '20 m3/h' } });
  assert.ok(rows.some((row) => row.label === 'القدرة' && row.value === '1.5 HP'));
  assert.ok(rows.some((row) => row.label === 'معدل التدفق' && row.value === '20 m3/h'));
  assert.ok(rows.some((row) => row.label === 'حالة التوفر'));
});

test('normalizeProductSort ونظيره للمشاريع يتحققان من القيم', () => {
  assert.equal(normalizeProductSort('price_asc'), 'price_asc');
  assert.equal(normalizeProductSort('باطل'), PRODUCT_SORTS[0].value);
  assert.equal(normalizeProductSort(undefined), PRODUCT_SORTS[0].value);
  assert.equal(normalizeProjectSort('oldest'), 'oldest');
  assert.equal(normalizeProjectSort('xxx'), PROJECT_SORTS[0].value);
});

test('collectProjectTags يجمع الوسوم ويحصيها ويرتبها', () => {
  const tags = collectProjectTags([
    { tags: ['فلترة', 'إضاءة'] },
    { tags: ['فلترة'] },
    { tags: null },
  ]);
  const filtering = tags.find((t) => t.tag === 'فلترة');
  assert.equal(filtering.count, 2);
  assert.equal(tags[0].tag, 'فلترة');
});

test('withQuery يبني روابط مع تجاهل الفراغات', () => {
  assert.equal(withQuery('/products', { q: 'مضخة', page: 2 }), '/products?q=%D9%85%D8%B6%D8%AE%D8%A9&page=2');
  assert.equal(withQuery('/products', { q: '', page: undefined }), '/products');
});

test('clampPage و pageCount يحسبان الترقيم', () => {
  assert.equal(clampPage(undefined, 5), 1);
  assert.equal(clampPage('3', 5), 3);
  assert.equal(clampPage(9, 5), 5);
  assert.equal(clampPage(-2, 5), 1);
  assert.equal(pageCount(25, 12), 3);
  assert.equal(pageCount(0, 12), 1);
});
