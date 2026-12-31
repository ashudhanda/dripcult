# DRIPCULT — Streetwear Ecommerce Demo

Dark streetwear theme + light mode toggle. Pure HTML/CSS/JS — koi build step nahi.
GSAP (core only) CDN se load hota hai — ScrollTrigger aur Lenis use nahi hote, scrolling native hai.

## 🚀 Kaise chalaye

1. Folder VS Code me kholo
2. **Live Server** extension se `index.html` run karo (ya bas double-click karke browser me kholo)
3. Done ✅

## 🖼️ Images kaise add kare (IMPORTANT)

Saari images `images/` folder me jayengi. **3:4 ratio (1080x1440), .jpg format.**

### Site images
| File | Kaha dikhti hai |
|---|---|
| `images/hero.jpg` | Homepage hero (model shot, portrait) |
| `images/lookbook.jpg` | "Don't Blend In" banner (wide/landscape best) |

### Product images — `images/products/` folder me
Har product ki 4 images, naming EXACT ye honi chahiye:

| Product | Files |
|---|---|
| 1. Urban Rebel Oversized Tee | `1-front.jpg`, `1-back.jpg`, `1-model-front.jpg`, `1-model-back.jpg` |
| 2. Stay Real Acid Wash Tee | `2-front.jpg`, `2-back.jpg`, `2-model-front.jpg`, `2-model-back.jpg` |
| 3. Tactical Olive Cargo Pants | `3-front.jpg` ... `3-model-back.jpg` |
| 4. Vintage Baggy Denim | `4-front.jpg` ... `4-model-back.jpg` |
| 5. Rust Wave Cuban Shirt | `5-front.jpg` ... `5-model-back.jpg` |
| 6. Summit Heavyweight Hoodie | `6-front.jpg` ... `6-model-back.jpg` |
| 7. Neon Retro Chunk Sneakers | `7-front.jpg` ... `7-model-back.jpg` |
| 8. Stealth Cargo Joggers | `8-front.jpg` ... `8-model-back.jpg` |

> Jab tak image nahi hai, site placeholder dikhayegi (broken nahi lagegi).

## ➕ Naya product kaise add kare

1. `js/products.js` me `PRODUCTS` array me ek entry add karo — `id` unique hona chahiye. Galti se id repeat ho jaye to browser console me warning aati hai (duplicate id wala card galat product kholta hai, isliye warning ko ignore mat karo). Id galti se string me likh diya (`"9"`) to bhi product page, cart aur order kaam karte hain — lekin `1` aur `"1"` ek hi id maane jayenge, warning wahi pakdegi. Id likhna bhool jao to bhi warning aati hai.
2. `category` in me se ek ho: `tshirts`, `shirts`, `bottoms`, `hoodies`, `footwear` — shop filters se match karta hai, warna product sirf "All" me dikhega.
3. `images/products/` me uski 4 images daalo: `<id>-front.jpg`, `<id>-back.jpg`, `<id>-model-front.jpg`, `<id>-model-back.jpg`.
4. `sizes` zaroor do — tees/shirts/hoodies ke liye `S`–`XXL`, bottoms ke liye waist `28`–`36`, footwear ke liye `UK 6`–`UK 10`. Sizes string me likho (`"28"`); number me likh diye to bhi site unhe string maan kar order kar leti hai, aur duplicate/blank size apne aap hat jata hai. Size ke aas-paas galti se space aa jaye (`" M "`) to bhi add-to-cart kaam karta hai. Agar kisi product ki sizes list khaali ho to product page ke dono "Add to Cart" button disable ho jate hain (sizes aane par wapas enable).
5. `fit` me us product ka fit note likho — product page ka "Fabric & Fit" section yahi dikhata hai.
6. Shop page ka piece count aur discount badge apne aap update ho jate hain — kuch hard-code nahi karna.
7. Naam/tag me `<`, `&` ya `"` ho to bhi safe hai — `js/main.js` unhe HTML me daalne se pehle escape karta hai. Image ke naam me space ya `#` ho to bhi URL encode ho jata hai, aur comma wala naam bhi card cycler ko confuse nahi karta.
8. Product ka `name`/`desc` likhna bhool jao to site "undefined" nahi dikhati — naam ki jagah "Unnamed product" aata hai. Naam/tag ke aas-paas extra space ho to trim ho jata hai; khaali tag ka empty pill nahi banta, aur khaali `fit` par default fit note dikhta hai.
9. Price/MRP galti se negative ya text likh diya to site use ₹0 maan leti hai — total kabhi negative nahi hoga aur discount badge 0–100% ke andar rehta hai. Decimal price (`799.50`) nearest rupee me round ho jati hai, taaki card, cart total aur WhatsApp order hamesha ek hi rakam dikhayein. `images` list me blank/null entry aa jaye to wo ignore ho jati hai (broken image nahi dikhti), aur ek hi image naam do baar likh diya to duplicate thumbnail/cycle nahi hota, aur `category`/`tag` me case ya extra space (`"Tshirts"`, `" tshirts "`) ho to bhi product apne filter me dikhta hai.

## ⚙️ Customize karna

- **WhatsApp number**: `js/main.js` me sabse upar `WHATSAPP_NUMBER` change karo (country code ke saath, bina `+` ke, e.g. `919876543210`)
- **Products/prices**: `js/products.js` me edit karo — naam, price, MRP, description, sizes
- **Brand name**: HTML files me `DRIPCULT` find & replace karo
- **Accent color**: `css/style.css` me `--accent: #c6f527` change karo

## 🌓 Theme toggle

Navbar me right side ☀️ / 🌙 button — dark ↔ light. User ki choice localStorage me save hoti hai.

## 📦 Features

- Fully mobile responsive (2-col grid, fullscreen menu, sticky add-to-cart bar)
- GSAP hero entrance animation (scrolling native hai, koi smooth-scroll library nahi)
- Cart (localStorage) + WhatsApp checkout — catalogue se hata diye gaye product ki stale cart entry checkout par purge ho jati hai (dead click nahi); khali cart par Checkout button disable rehta hai; cart count aur Checkout button sirf catalogue me maujood products ginte hain (stale entries badge/count nahi badhati); ek size ki quantity 99 par capped hai, aur stored cart me id/qty string me ho to bhi row reload par bach jati hai (bina size wali junk row hat jati hai)
- Shop page filters (category-wise) — koi filter match na kare to "No products in this category yet." dikhta hai, catalogue khali ho to hi "No products yet."; filter aur size button groups labelled hain, filter buttons par static aria-pressed bhi hai (JS use sync rakhta hai)
- Homepage "Shop By Category" tiles paanchon categories cover karte hain (tees, shirts, bottoms, hoodies, footwear); footer Shop list bhi wahi paanch dikhata hai
- Cart drawer me qty +/− ya Remove dabane ke baad keyboard focus wahi rehta hai (re-render ke baad equivalent control par wapas); theme toggle button batata hai kis theme par switch hoga; product gallery zoom prefers-reduced-motion ka samman karta hai
- Product page: 4-image gallery (active thumbnail `aria-current` se announce hota hai), size selector, WhatsApp order button; jis product ki koi image na ho uska gallery placeholder dikhata hai; gallery image ka src JS set karta hai; bina image wale product ka cart/card placeholder product ka naam dikhata hai
- Cart drawer aur mobile menu layered overlays hain — Escape sirf upar wali layer band karta hai, aur body scroll lock dono me se koi ek khula ho to bhi bana rehta hai; band mobile menu tab order me nahi aata. Khula cart drawer Tab ko apne andar hi rakhta hai — drawer ke khaali hisse par click karke focus page par gir jaye to bhi Tab wapas drawer me aa jata hai
- Card par hover ya keyboard focus — dono image cycle chalate hain, aur ek ke hatne se dusra band nahi hota
- Cart aur theme doosre tab me badle to is tab me bhi sync ho jate hain (back/forward cache se page wapas aaye tab bhi; doosre tab me storage clear ho jaye to bhi ye tab default theme aur khali cart par aa jata hai); cart button ka label item count bhi batata hai, taaki screen reader ko count sunai de
- Shop page GSAP load nahi karta (waha kuch animate nahi hota) — GSAP sirf homepage hero aur product gallery zoom ke liye hai
- Image missing ho toh graceful placeholder

## 🔗 Shop filters (deep links)

Shop page ko pre-filtered khola ja sakta hai: `shop.html?cat=tshirts` (ya `shirts`, `bottoms`, `hoodies`, `footwear`). `shop.html?cat=new` sirf "New Drop" tag wale products dikhata hai — navbar ka New Drop link yahi use karta hai. Category ki value `js/products.js` ke `category` field se match karni chahiye; koi galat/unknown value ho to page "All" dikhata hai. Value ke case ya aas-paas ke space se farak nahi padta (`?cat=TShirts` bhi chalega), aur filter badalne par URL ke baaki params (utm waghera) aur hash bane rehte hain.

## 🌐 Deploy (FREE)

1. GitHub pe repo banao, code push karo
2. [Netlify](https://netlify.com) / [Vercel](https://vercel.com) pe "Import from GitHub" — done
3. Ya GitHub Pages: repo Settings → Pages → branch select karo 
