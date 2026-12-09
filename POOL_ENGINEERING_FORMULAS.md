# معادلات نظام التصميم الهندسي — Aqua Vision

> الإصدار: 1.0.0  
> هذه الوثيقة تصف المعادلات المنفذة فعليًا في `lib/engineering/`.  
> كل معادلة مرتبطة بالملف والدالة، مع الوحدات والتحذيرات.

---

## 1. الوحدات الأساسية

| الكمية | الوحدة الأساسية | تحويلات معلنة |
|---|---|---|
| الطول | m | 1 m = 1000 mm |
| المساحة | m² | — |
| الحجم | m³ | 1 m³ = 1000 L |
| التدفق | m³/h | 1 m³/h = 0.27778 L/s = 1/3600 m³/s |
| الضغط | kPa / bar | 1 bar = 100 kPa |
| السرعة | m/s | — |
| الحرارة | °C | ΔT بـ K مساوٍ لـ ΔT بـ °C |
| الطاقة | kWh | — |
| القدرة | kW / HP | 1 HP = 0.7457 kW |
| الوزن | kg | — |
| العملة | EGP | حسب إعداد المشروع |

**قاعدة إلزامية:** تُحوَّل كل التدفقات إلى m³/s قبل معادلات Darcy-Weisbach وHazen-Williams.

---

## 2. هندسة المسبح — `geometry.ts`

### 2.1 المخطط المنتظم

- مستطيل: `A = L × W`
- مربع: `A = L²`
- دائرة: `A = π r²`, `P = 2πr`
- بيضاوي: `A = π a b`، والمحيط بتقريب رامانوجان الثاني

### 2.2 العمق المتغير خطيًا

عند تغير العمق خطيًا على المحور X:

```text
d(x) = d1 + (d2 − d1) × (x − x_min) / (x_max − x_min)
V = ∬ d(x) dA
```

للمضلع، تُحسب قيمة العمق عند إحداثي X للمركز الهندسي (Centroid)، وهو مكافئ لتكامل دالة خطية على مساحة مستوية:

```text
V = A × d(x_centroid)
```

> لا يُستخدم «متوسط العمق البسيط» إلا عندما يكون التغير خطيًا على كامل المساحة.

### 2.3 مساحة القاع المائل

```text
A_floor = A_plan × √(1 + slope²)
slope = |d2 − d1| / (x_max − x_min)
```

### 2.4 مساحة الحوائط

لكل ضلع بطول `e` وعمقين طرفيين `d_a`, `d_b`:

```text
A_wall = Σ e × (d_a + d_b) / 2
```

### 2.5 القطاعات المركبة

```text
V_total = Σ V_i
A_water = Σ A_i
A_wall,effective = Σ A_wall,i − خصم الحوائط المشتركة
```

### 2.6 الشاطئ المائي والسلالم والجلسات

- الشاطئ: `V_beach = A_beach × d_max × 0.5` (إسفين خطي من 0 إلى أقصى عمق)
- إزاحة السلالم/الجلسات تُخصم من الحجم: `V_net = V_plan − V_displacement + V_beach`
- مساحة التشطيبات: `A_finish = A_floor + A_wall + A_steps + A_benches + A_beach,slope`
- العزل: `A_wp = A_finish × (1 + detail% / 100)`

### 2.7 الحافة والأرضية المحيطة (تقديرية)

```text
L_coping = P
A_deck ≈ P × deckWidth + 4 × deckWidth²
```

> `A_deck` تقدير هندسي ويجب مراجعته على المخطط المعماري.

---

## 3. الهيدروليك — `hydraulics.ts`

### 3.1 زمن التدوير والتدفق

```text
Q_base = V / T
Q_reserve = Q_base × reserve%
Q_design = Q_base + Q_reserve
```

`T` قيمة تصميمية؛ إذا تُرك صفرًا يُستخدم اقتراح المحرك ويُصنّف `default` مع تحذير.

### 3.2 توزيع التدفقات

```text
Q_main = Q_design × mainShare%
Q_skimmer = Q_design × skimmerShare%
```

يجب أن يكون `mainShare + skimmerShare = 100%`، وإلا يظهر تنبيه `high`.

### 3.3 عدد السكيمرات

```text
N_flow = ⌈Q_skimmer / Q_skimmer,unit⌉
N_area = ⌈A_surface / A_skimmer,max⌉
N = max(1, N_flow, N_area)
```

### 3.4 المصارف الرئيسية

```text
N_drain = max(1, ⌈Q_main / Q_outlet,max⌉)
```

إذا كان `N_drain = 1` يظهر تحذير سلامة انحشار (`high`) ويُطلب غطاء معتمد/مخرجان حسب المعيار.

### 3.5 خزان الموازنة

```text
V_operating = Q_design × bufferMinutes / 60
V_displacement = V_per_bather × peakBathers
V_surge = A_surface × surgeDepth
V_backwash = Q_backwash × t_backwash / 60
V_dead = A_surface × deadDepth
V_subtotal = V_operating + V_displacement + V_surge + V_backwash + V_dead
V_reserve = V_subtotal × reserve%
V_total = V_subtotal + V_reserve
```

كل مكوّن يظهر منفصلًا في التقرير.

---

## 4. المواسير — `pipes.ts`

### 4.1 المساحة والسرعة

```text
A = π D² / 4
v = Q / A        (Q بـ m³/s، D بـ m)
```

### 4.2 Darcy-Weisbach

```text
h_f = f × (L / D) × (v² / 2g)
g = 9.80665 m/s²
```

### 4.3 معامل الاحتكاك

- إذا `Re < 2000`: `f = 64 / Re`
- إذا `Re ≥ 2000`: حل تكراري لـ Colebrook-White:

```text
1/√f = −2 log10( ε/(3.7D) + 2.51/(Re√f) )
```

البداية من تقريب Swamee-Jain ثم 30 تكرارًا كحد أقصى.

### 4.4 الفواقد الموضعية

```text
h_m = ΣK × (v² / 2g)
```

### 4.5 Hazen-Williams (مقارنة)

```text
h_f = 10.67 × L × Q^1.852 / (C^1.852 × D^4.87)
```

`Q` بـ m³/s، `D` بـ m. تُعرض النتيجة للمقارنة فقط ولا تُجمع مع Darcy-Weisbach.

### 4.6 TDH

```text
TDH = Static Head + Pipe Friction + Fitting Losses + Equipment Losses
```

يُحسب لكل وضع: `filtration`, `backwash`, `rinse`, `heating`, `features`, `vacuum`.

### 4.7 حدود السرعة الافتراضية

| نوع الخط | الحد m/s |
|---|---|
| Suction | 1.2 |
| Discharge | 2.0 |
| Return | 2.5 |
| Backwash | 2.5 |
| Drain | 1.5 |
| Feature | 2.5 |
| Vacuum | 1.5 |
| Overflow | 1.0 |

> هذه حدود تشغيلية أولية، ويجب تأكيدها من مواصفات المشروع/المعيار.

---

## 5. المضخات — `pumps.ts`

### 5.1 القدرة

```text
P_h = ρ g Q H / 1000          [kW، Q بـ m³/s]
P_shaft = P_h / η_pump
P_electric = P_h / (η_pump × η_motor)
HP = P_electric / 0.7457
```

### 5.2 نقطة التشغيل

يُبنى منحنى النظام:

```text
H_system(Q) = H_static + k Q²
k = (H_design − H_static) / Q_design²
```

تُقطع مع منحنى المضخة المُدخل (استيفاء خطي بين نقاط الكتالوج). إذا لم يوجد تقاطع داخل النطاق → تحذير `high`.

`H_static` يأتي من جدول TDH، ولا يُفترض كنسبة من الرفع.

### 5.3 NPSH

```text
NPSHa = (P_atm − P_v)/(ρg) + H_s − h_f,suction
```

- `P_atm` من الارتفاع: `101.325 × (1 − 2.25577e-5 z)^5.25588` kPa
- `P_v` من Antoine
- إذا `NPSHr` غير متوفر → تحذير `high` ولا يمكن التحقق من التكهف
- إذا `NPSHa < NPSHr` → تحذير `critical`

### 5.4 الاختيار من الكتالوج

الاستبعاد إذا:

- المنحنى أقل من نقطتين
- أقصى تدفق أقل من التصميم
- Shutoff head أقل من TDH
- الجهد/الأطوار غير متوافقة
- الرفع عند تدفق التصميم أقل من TDH
- `NPSHr > NPSHa`

ثم يُختار أقل هامش رفع مع أعلى كفاءة، وتُعرض بدائل.

---

## 6. الفلاتر — `filters.ts`

```text
A_filter = Q_design / FiltrationRate
N_units = max(1, ⌈A_filter / A_unit⌉, ⌈Q_design / Q_unit,max⌉)
A_unit,actual = max(A_unit, A_filter / N_units)
Rate_actual = Q_design / (A_unit,actual × N_units)
```

الوسائط:

```text
V_media = A_total × bedDepth
m_media = V_media × bulkDensity
```

الغسيل العكسي:

```text
Q_backwash = A_total × backwashRate
V_backwash = Q_backwash × t_backwash / 60
```

> معدل الترشيح والغسيل العكسي وكثافة الوسائط يجب أن تأتي من كتالوج الفلتر/المعيار.

---

## 7. كيمياء المياه — `chemistry.ts`

### 7.1 LSI

```text
LSI = pH + TF + CF + AF − TDSF
```

- `TF`: جدول حرارة (0.0 عند 0°C → 1.0 عند 53°C)
- `CF ≈ log10(CH) − 0.4`
- `AF ≈ log10(TA_corrected)`
- `TA_corrected = TA − CYA/3`
- `TDSF`: 12.1 → 12.5 حسب TDS

الحالة: `−0.3 ≤ LSI ≤ +0.3` متوازن.

### 7.2 جرعة الكلور

```text
m_active(g) = ΔC(mg/L) × V(m³)
m_product = m_active / activeFraction
```

مثال: 50 m³ ورفع 1 mg/L → 50 g مادة فعالة. منتج 65% → 76.92 g منتج.

تُحسب أيضًا إضافات المنتج إلى:

- عسر الكالسيوم المكافئ
- CYA
- القلوية
- TDS

### 7.3 الملح

```text
m_salt(kg) = V × (C_target − C_current) / 1000 / purity
```

### 7.4 الحمض

لا تُحسب جرعة الحمض من فرق pH وحده. تُستخدم `Acid Demand`:

```text
V_acid,base = AcidDemand(mL/10m³) × (V/10) / 1000
V_acid = V_acid,base × (31.45 / acidStrength%)
```

إذا ارتفع pH دون Acid Demand → تحذير `high` وعدم حساب الجرعة.

---

## 8. التسخين — `heating.ts`

### 8.1 رفع الحرارة

```text
E(kWh) = 1.163 × V(m³) × ΔT(K)
P_heat-up(kW) = E / t(h)
```

> 1.163 تقريب لـ `ρ Cp / 3600` للماء.

### 8.2 التبخر (ASHRAE)

```text
w = (A / Y) × (p_w − p_a) × (0.089 + 0.0782 V_wind) × F_a
```

- `w` kg/s
- `A` m²
- `Y` kJ/kg
- `p` kPa
- `V_wind` m/s
- `F_a` معامل النشاط

### 8.3 الحمل الحراري

```text
Q_conv = h_c × A × (T_w − T_a)
h_c = 3.1 + 4.1 V_wind     [W/m²K]
```

### 8.4 الإشعاع

```text
Q_rad = ε σ A (T_w⁴ − T_sky⁴)
σ = 5.670374419e-8 W/m²K⁴
```

### 8.5 التوصيل ومياه التعويض والأنابيب

```text
Q_cond = U × A_envelope × (T_w − T_ground)
V_makeup ≈ (w × 3600 × 24)/1000 + V_backwash
Q_makeup = V_makeup × 1.163 × (T_w − T_makeup) / 24
Q_pipes = مدخل من تصميم الأنابيب/المعدات
```

### 8.6 القدرة المطلوبة والسخان

```text
P_required = P_heat-up + ΣQ_loss
```

- كهربائي: `P_installed = P_thermal` أو `P_electric`
- مضخة حرارية: `P_thermal = P_electric × COP`
- غاز: `P_thermal × boilerEfficiency`
- مبادل: `P_exchanger`
- شمسي: `P_thermal × solarFraction%`

### 8.7 الغطاء

```text
P_covered = P_surface × (1 − coverHours/24 + (coverHours/24) × coverLossFactor) + P_other
Saving_daily = (P_uncovered − P_covered) × 24
Payback = CoverCost / (Saving_monthly × EnergyPrice)
```

---

## 9. الكهرباء — `electrical.ts`

```text
I_1φ = P / (V × PF)
I_3φ = P / (√3 × V × PF)
P_demand = P_connected × demandFactor
Breaker = أصغر مقاس ≥ I × 1.25
```

> لا تُحسب مقاسات الكابلات. يظهر تحذير إلزامي بمراجعة مهندس كهرباء وتطبيق IEC 60364-7-702.

---

## 10. الحصر المدني — `civil.ts`

### 10.1 الحفر

```text
Depth = maxDepth + blinding + floor + allowance
A_bottom = A_plan + P × workAllowance + π × workAllowance²
A_top = A_bottom + P_bottom × slope + π × slope²
V_actual = (Depth/3) × (A_bottom + A_top + √(A_bottom × A_top))
V_theoretical = A_plan × Depth
```

### 10.2 الخرسانة

```text
V_blinding = A_bottom × t_blinding
V_floor = A_plan × t_floor
V_walls = P × wallHeight × t_wall
V_beam = P × beamWidth × beamDepth
V_total = Σ العناصر + غرفة المعدات + خزان الموازنة + السلالم
```

### 10.3 الحديد

```text
Weight(kg/m) = d² / 162
Weight_total = Σ Length × (d²/162) × (1 + lap%) × (1 + waste%)
```

> الحديد حصر مبدئي، وتفاصيل التسليح من التصميم الإنشائي المعتمد.

### 10.4 العزل والتشطيبات

```text
Primer(L) = A_wp × rate
Membrane(kg) = A_wp × layers × rate
Mesh(m²) = A_wp × rate
Tiles = ⌈A_finish / tileArea⌉ × (1 + waste%)
Adhesive/Grout = A_finish × rate
```

---

## 11. الكميات والتسعير — `boq.ts`

```text
PurchaseQty = NetQty × (1 + Waste%)
LineTotal = PurchaseQty × UnitPrice
```

التكاليف غير المباشرة:

```text
Labor = Base × labor%
Equipment = Base × equipment%
Transport = Base × transport%
Admin = Base × admin%
Testing = Base × testing%
Contingency = Base × contingency%
Margin = (Base + Directs) × margin%
VAT = (Base + Directs + Margin) × vat%
Total = Base + Directs + Margin + VAT
```

- `Base` = مجموع البنود المسعّرة فقط.
- إذا كان سعر أي بند صفرًا → `priced = false` ويظهر كغير مسعّر.
- `Completeness% = عدد المسعّر / إجمالي البنود`.
- السيناريوهات: اقتصادي/متوسط/مرتفع بمعاملات قابلة للتعديل.

---

## 12. التحقق والجاهزية — `validation.ts`

- تجميع تحذيرات كل الوحدات + فحوص متقاطعة.
- إزالة التكرار مع الاحتفاظ بأشد خطورة.
- الترتيب: `critical` → `high` → `medium` → `low`.
- `canApprove = (criticalCount === 0)`.
- أمثلة على الفحوص المتقاطعة:
  - قدرة الفلاتر < التدفق التصميمي
  - TDH صفر
  - رفع نقطة التشغيل ≠ TDH
  - السخان غير كافٍ
  - BOQ بلا أسعار
  - الخرسانة بلا حديد
  - فقد حراري صفر
  - معامل قدرة غير مدخل

---

## 13. التقرير والتصدير — `report.ts`

- تقرير HTML كامل بالعربية RTL مع 13 قسمًا.
- يحتوي: الغلاف، البيانات، الهندسة، الهيدروليك، المواسير، TDH، المضخة، الفلاتر، الكيمياء، التسخين، الكهرباء، المدني، BOQ، الافتراضات، التحقق، المراجع.
- كل جدول نتائج يعرض المصدر والمعادلة.
- زر `window.print()` لطباعة/حفظ PDF.
- CSV بترميز UTF-8 BOM، وفواصل CRLF، وتصدير كل بنود BOQ.

---

## 14. ملاحظات دقة إلزامية

1. القيم الافتراضية (زمن التدوير، معدلات الترشيح، حدود السرعة، كثافات الوسائط) **ليست حقائق تصميمية** ويجب تأكيدها.
2. لا تُختار المضخة بدون منحنى فعلي؛ النتيجة تبقى أولية.
3. لا يُعتمد التصميم الإنشائي/الكهربائي آليًا.
4. لا تُجمع نتائج Darcy-Weisbach وHazen-Williams؛ الثانية للمقارنة.
5. أي معادلة أو معامل غير موثق يظهر كتحذير أو يوقف الحساب المرتبط.
