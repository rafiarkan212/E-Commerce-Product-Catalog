import { useEffect, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import { createRoot } from 'react-dom/client';

type Page = 'home' | 'products' | 'detail' | 'cart' | 'checkout' | 'wishlist' | 'about' | 'dashboard';
type SortOption = 'featured' | 'low' | 'high' | 'rating';
type Product = {
	id: number;
	title: string;
	description: string;
	price: number;
	rating: number;
	category: string;
	thumbnail: string;
};
type CartItem = Product & { qty: number };
type ProductCardProps = { product: Product; wished?: boolean; onWish?: (product: Product) => void; onAdd?: (product: Product) => void; onOpen: (product: Product) => void };
type HomeProps = { products: Product[]; onShop: () => void; onProduct: (product: Product) => void; onAdd: (product: Product) => void };
type CatalogProps = { products: Product[]; allCount: number; categories: string[]; category: string; setCategory: Dispatch<SetStateAction<string>>; query: string; setQuery: Dispatch<SetStateAction<string>>; sort: SortOption; setSort: Dispatch<SetStateAction<SortOption>>; pageNumber: number; setPageNumber: Dispatch<SetStateAction<number>>; loading: boolean; error: boolean; retry: () => Promise<void>; onWish: (product: Product) => void; wishlist: Product[]; onAdd: (product: Product) => void; onOpen: (product: Product) => void };
type DetailProps = { product: Product; wished: boolean; onWish: (product: Product) => void; onAdd: (product: Product) => void; onBack: () => void };
type CartProps = { cart: CartItem[]; total: number; onQty: (id: number, amount: number) => void; onRemove: (id: number) => void; onShop: () => void; onCheckout: () => void };
type CheckoutProps = { total: number; onBack: () => void; onDone: () => void };
type WishlistProps = { items: Product[]; onWish: (product: Product) => void; onAdd: (product: Product) => void; onOpen: (product: Product) => void };

const API = 'https://dummyjson.com';
const FALLBACK: Product[] = [
	{ id: 1, title: 'AirPods Max', description: 'Computational audio with a custom acoustic design.', price: 549, rating: 4.8, category: 'audio', thumbnail: 'https://cdn.dummyjson.com/product-images/beauty/essence-mascara-lash-princess/1.webp' },
	{ id: 2, title: 'Galaxy S24', description: 'The new standard for mobile intelligence.', price: 899, rating: 4.7, category: 'smartphones', thumbnail: 'https://cdn.dummyjson.com/product-images/smartphones/iphone-13/1.webp' },
	{ id: 3, title: 'MacBook Pro 14', description: 'Mind-blowing performance in a compact frame.', price: 1899, rating: 4.9, category: 'laptops', thumbnail: 'https://cdn.dummyjson.com/product-images/laptops/macbook-pro/1.webp' }
];

function Icon({ children }: { children: ReactNode }) {
	return <span className="icon" aria-hidden="true">{children}</span>;
}

function Stars({ rating = 4.5 }: { rating?: number }) {
	const filled = Math.round(rating);
	return (
		<span className="stars">
			{'★'.repeat(filled)}
			<span>{'★'.repeat(5 - filled)}</span>
		</span>
	);
}

function App() {
	const [page, setPage] = useState<Page>('home');
	const [menuOpen, setMenuOpen] = useState(false);
	const [products, setProducts] = useState<Product[]>([]);
	const [categories, setCategories] = useState<string[]>([]);
	const [selected, setSelected] = useState<Product | null>(null);
	const [cart, setCart] = useState<CartItem[]>(() => JSON.parse(localStorage.getItem('arkan-cart') || '[]'));
	const [wishlist, setWishlist] = useState<Product[]>(() => JSON.parse(localStorage.getItem('arkan-wishlist') || '[]'));
	const [query, setQuery] = useState('');
	const [category, setCategory] = useState('all');
	const [sort, setSort] = useState<SortOption>('featured');
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState(false);
	const [dark, setDark] = useState(() => localStorage.getItem('arkan-dark') === 'true');
	const [toast, setToast] = useState('');
	const [pageNumber, setPageNumber] = useState(1);
	const perPage = 8;

	useEffect(() => { loadProducts(); loadCategories(); }, []);
	useEffect(() => { localStorage.setItem('arkan-cart', JSON.stringify(cart)); }, [cart]);
	useEffect(() => { localStorage.setItem('arkan-wishlist', JSON.stringify(wishlist)); }, [wishlist]);
	useEffect(() => { if (dark) document.body.classList.add('dark'); else document.body.classList.remove('dark'); localStorage.setItem('arkan-dark', String(dark)); }, [dark]);
	async function loadProducts(): Promise<void> { setLoading(true); setError(false); try { const response = await fetch(`${API}/products?limit=100`); if (!response.ok) throw Error(); setProducts((await response.json()).products); } catch { setProducts(FALLBACK); setError(true); } finally { setLoading(false); } }
	async function loadCategories(): Promise<void> { try { const data = await (await fetch(`${API}/products/categories`)).json(); setCategories(data.map((item: string | { slug: string }) => typeof item === 'string' ? item : item.slug)); } catch { setCategories(['smartphones', 'laptops', 'tablets', 'audio']); } }
	function notify(message: string) { setToast(message); setTimeout(() => setToast(''), 2200); }
	function navigate(next: Page) { setPage(next); setSelected(null); setMenuOpen(false); window.scrollTo(0, 0); }
	function openProduct(product: Product) { setSelected(product); setPage('detail'); window.scrollTo(0, 0); }
	function addToCart(product: Product) { setCart(items => { const found = items.find(item => item.id === product.id); return found ? items.map(item => item.id === product.id ? { ...item, qty: item.qty + 1 } : item) : [...items, { ...product, qty: 1 }]; }); notify('Added to your bag'); }
	function updateQty(id: number, amount: number) { setCart(items => items.map(item => item.id === id ? { ...item, qty: Math.max(1, item.qty + amount) } : item)); }
	function toggleWish(product: Product) { setWishlist(items => items.some(item => item.id === product.id) ? items.filter(item => item.id !== product.id) : [...items, product]); }
	const filtered = products.filter(product => (category === 'all' || product.category === category) && product.title.toLowerCase().includes(query.toLowerCase())).sort((a, b) => sort === 'low' ? a.price - b.price : sort === 'high' ? b.price - a.price : sort === 'rating' ? b.rating - a.rating : 0);
	const visible = filtered.slice((pageNumber - 1) * perPage, pageNumber * perPage);
	const total = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
	const cartCount = cart.reduce((sum, item) => sum + item.qty, 0);
	return (
		<div className="app min-h-screen antialiased">
			<header className="nav">
				<button className="brand" onClick={() => navigate('home')}>
					<span className="brand-mark">A</span> ARKAN <em>STORE</em>
				</button>
				<button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle navigation">{menuOpen ? '×' : '☰'}</button>
				<nav className={menuOpen ? 'open' : ''}>
					<button className={page === 'home' ? 'active' : ''} onClick={() => navigate('home')}>Home</button>
					<button className={page === 'products' ? 'active' : ''} onClick={() => navigate('products')}>Shop</button>
					<button className={page === 'dashboard' ? 'active' : ''} onClick={() => navigate('dashboard')}>Dashboard</button>
					<button onClick={() => navigate('about')}>About</button>
				</nav>
				<div className="nav-actions">
					<button className={`theme-toggle${dark ? ' is-dark' : ''}`} onClick={() => setDark(!dark)} title="Toggle dark mode" aria-pressed={dark}>
						<span className="theme-toggle-label">{dark ? 'Day' : 'Night'}</span>
						<span className="theme-toggle-track"><span className="theme-toggle-knob"><Icon>{dark ? '☼' : '☾'}</Icon></span></span>
					</button>
					<button onClick={() => navigate('wishlist')} title="Wishlist"><Icon>♡</Icon><sup>{wishlist.length}</sup></button>
					<button onClick={() => navigate('cart')} title="Cart"><Icon>🛒</Icon><sup>{cartCount}</sup></button>
				</div>
			</header>

			<main>
				{page === 'home' && <Home products={products} onShop={() => navigate('products')} onProduct={openProduct} onAdd={addToCart} />}
				{page === 'products' && (
					<Catalog
						products={visible}
						allCount={filtered.length}
						categories={categories}
						category={category}
						setCategory={setCategory}
						query={query}
						setQuery={setQuery}
						sort={sort}
						setSort={setSort}
						pageNumber={pageNumber}
						setPageNumber={setPageNumber}
						loading={loading}
						error={error}
						retry={loadProducts}
						onWish={toggleWish}
						wishlist={wishlist}
						onAdd={addToCart}
						onOpen={openProduct}
					/>
				)}
				{page === 'detail' && selected && <Detail product={selected} wished={wishlist.some(item => item.id === selected.id)} onWish={toggleWish} onAdd={addToCart} onBack={() => navigate('products')} />}
				{page === 'cart' && <Cart cart={cart} total={total} onQty={updateQty} onRemove={id => setCart(items => items.filter(item => item.id !== id))} onShop={() => navigate('products')} onCheckout={() => navigate('checkout')} />}
				{page === 'checkout' && <Checkout total={total} onBack={() => navigate('cart')} onDone={() => { setCart([]); notify('Order placed. Thank you!'); navigate('home'); }} />}
				{page === 'wishlist' && <Wishlist items={wishlist} onWish={toggleWish} onAdd={addToCart} onOpen={openProduct} />}
				{page === 'about' && <About />}
				{page === 'dashboard' && <Dashboard products={products} cartCount={cartCount} />}
			</main>

			{toast && <div className="toast">{toast}</div>}
			<footer>
				<span>© 2024 ARKAN STORE</span>
				<span>Good tech. Better living.</span>
				<span>Instagram &nbsp; / &nbsp; Pinterest</span>
			</footer>
		</div>
	);
}

function Home({ products, onShop, onProduct, onAdd }: HomeProps) {
	return (
		<>
			<section className="hero">
				<div className="hero-copy">
					<span className="eyebrow">NEW ARRIVALS / DROP 04</span>
					<h1>Technology,<br /><i>refined.</i></h1>
					<p>Beautifully considered tools for a more intentional digital life.</p>
					<button className="primary" onClick={onShop}>Explore the collection <span>↗</span></button>
				</div>
				<div className="hero-art"><div className="orb"></div><div className="floating-card">ARKAN<br /><strong>04<span>/24</span></strong></div><div className="device">◒</div></div>
			</section>
			<section className="featured">
				<div className="row-title"><span className="eyebrow">CURATED FOR YOU</span><button onClick={onShop}>View all ↗</button></div>
				<div className="feature-grid">{products.slice(0, 3).map(product => <ProductCard key={product.id} product={product} onOpen={onProduct} onAdd={onAdd} />)}</div>
			</section>
			<section className="manifesto"><span className="eyebrow">OUR APPROACH</span><h2>Less noise.<br /><i>More signal.</i></h2><p>We look for the objects that make everyday life feel a little more considered. No clutter, no compromises.</p></section>
		</>
	);
}

function ProductCard({ product, wished, onWish, onAdd, onOpen }: ProductCardProps) {
	return (
		<article className="product-card">
			<button className="wish" onClick={() => onWish && onWish(product)}>{wished ? '♥' : '♡'}</button>
			<button className="product-image" onClick={() => onOpen(product)}><img src={product.thumbnail} alt={product.title} /></button>
			<div className="product-info"><div><span className="category">{product.category?.replace(/-/g, ' ')}</span><h3>{product.title}</h3></div><strong>${product.price.toLocaleString()}</strong></div>
			<div className="card-foot"><span><Stars rating={product.rating} /> <small>{product.rating}</small></span><button onClick={() => onAdd && onAdd(product)}>Add to bag <span>+</span></button></div>
		</article>
	);
}

function Loading() {
	return <div className="loading"><span></span><span></span><span></span><p>Loading the collection...</p></div>;
}
function Catalog({ products, allCount, categories, category, setCategory, query, setQuery, sort, setSort, pageNumber, setPageNumber, loading, error, retry, onWish, wishlist, onAdd, onOpen }: CatalogProps) {
	return (
		<section className="catalog">
			<div className="section-heading"><div><span className="eyebrow">THE COLLECTION / 2024</span><h1>Find your next<br /><i>essential.</i></h1></div><p>Intentionally designed tech for the way<br />you live, work, and play.</p></div>
			<div className="toolbar">
				<label className="search"><Icon>⌕</Icon><input value={query} onChange={event => { setQuery(event.target.value); setPageNumber(1); }} placeholder="Search products" /></label>
				<select value={category} onChange={event => { setCategory(event.target.value); setPageNumber(1); }}><option value="all">All categories</option>{categories.map(item => <option key={item} value={item}>{item.replace(/-/g, ' ')}</option>)}</select>
				<select value={sort} onChange={event => setSort(event.target.value as SortOption)}><option value="featured">Sort: Featured</option><option value="low">Price: Low to high</option><option value="high">Price: High to low</option><option value="rating">Top rated</option></select>
			</div>
			{error && <div className="notice">We couldn’t reach the catalogue service. Showing essentials while you reconnect. <button onClick={retry}>Retry</button></div>}
			{loading ? <Loading /> : <>
				<div className="product-grid">{products.map(product => <ProductCard key={product.id} product={product} wished={wishlist.some(item => item.id === product.id)} onWish={onWish} onAdd={onAdd} onOpen={onOpen} />)}</div>
				{!products.length && <div className="empty"><h2>No products found</h2><p>Try another search or category.</p></div>}
				<div className="pagination">{Array.from({ length: Math.ceil(allCount / 8) }, (_, index) => <button className={pageNumber === index + 1 ? 'current' : ''} onClick={() => setPageNumber(index + 1)} key={index}>{index + 1}</button>)}</div>
			</>}
		</section>
	);
}
function Detail({ product, wished, onWish, onAdd, onBack }: DetailProps) {
	return (
		<section className="detail">
			<button className="back" onClick={onBack}>← Back to collection</button>
			<div className="detail-layout">
				<div className="detail-image"><img src={product.thumbnail} alt={product.title} /></div>
				<div className="detail-copy">
					<span className="eyebrow">ARKAN OBJECT / {String(product.id).padStart(2, '0')}</span>
					<h1>{product.title}</h1>
					<div className="rating"><Stars rating={product.rating} /> <b>{product.rating}</b> <span>(128 reviews)</span></div>
					<p>{product.description}</p>
					<div className="price">${product.price.toLocaleString()} <small>USD</small></div>
					<div className="detail-actions"><button className="primary" onClick={() => onAdd(product)}>Add to bag <span>+</span></button><button className="outline" onClick={() => onWish(product)}>{wished ? '♥ Saved' : '♡ Save item'}</button></div>
					<div className="details-list"><div><b>Shipping</b><span>Free delivery on orders over $100</span></div><div><b>Returns</b><span>30-day easy returns</span></div><div><b>Reviews</b><span>“Simply the best version of it.”</span></div></div>
				</div>
			</div>
			<div className="reviews"><div><span className="eyebrow">FROM THE COMMUNITY</span><h2>Reviews from<br /><i>real life.</i></h2></div><div className="review"><Stars rating={5} /><p>“The details are incredible. It feels like someone actually thought about how I use it every day.”</p><b>— Mina R. / Verified buyer</b></div></div>
		</section>
	);
}
function Cart({ cart, total, onQty, onRemove, onShop, onCheckout }: CartProps) {
	return <section className="cart-page"><div className="section-heading compact"><div><span className="eyebrow">YOUR SELECTION</span><h1>Your bag <i>({cart.length})</i></h1></div></div>
		{cart.length ? <div className="cart-layout"><div>{cart.map(item => <div className="cart-item" key={item.id}><img src={item.thumbnail} alt="" /><div><span className="category">{item.category?.replace(/-/g, ' ')}</span><h3>{item.title}</h3><button className="remove" onClick={() => onRemove(item.id)}>Remove</button></div><div className="quantity"><button onClick={() => onQty(item.id, -1)}>−</button><span>{item.qty}</span><button onClick={() => onQty(item.id, 1)}>+</button></div><strong>${(item.price * item.qty).toLocaleString()}</strong></div>)}</div><aside className="summary"><span className="eyebrow">ORDER SUMMARY</span><div><span>Subtotal</span><b>${total.toLocaleString()}</b></div><div><span>Shipping</span><b className="green">Free</b></div><hr /><div className="grand"><span>Total</span><b>${total.toLocaleString()}</b></div><button className="primary full" onClick={onCheckout}>Proceed to checkout ↗</button></aside></div> : <div className="empty"><h2>Your bag is quiet.</h2><p>Find something useful, beautiful, or both.</p><button className="primary" onClick={onShop}>Start shopping ↗</button></div>}
	</section>;
}
function Checkout({ total, onBack, onDone }: CheckoutProps) {
	return <section className="checkout"><button className="back" onClick={onBack}>← Back to bag</button><div className="checkout-layout"><div><span className="eyebrow">ALMOST THERE</span><h1>Complete<br /><i>your order.</i></h1><label>Email address<input type="email" placeholder="you@example.com" /></label><label>Shipping address<input placeholder="Street and house number" /></label><div className="two"><label>City<input placeholder="Your city" /></label><label>Postcode<input placeholder="00000" /></label></div></div><aside className="summary"><span className="eyebrow">SECURE CHECKOUT</span><div className="grand"><span>Total due</span><b>${total.toLocaleString()}</b></div><p className="muted">This is a demo checkout. No payment will be taken.</p><button className="primary full" onClick={onDone}>Place order ↗</button></aside></div></section>;
}
function Wishlist({ items, onWish, onAdd, onOpen }: WishlistProps) {
	return <section className="catalog"><div className="section-heading compact"><div><span className="eyebrow">SAVED FOR LATER</span><h1>Your wishlist.</h1></div></div>{items.length ? <div className="product-grid">{items.map(product => <ProductCard key={product.id} product={product} wished onWish={onWish} onAdd={onAdd} onOpen={onOpen} />)}</div> : <div className="empty"><h2>Your wishlist is waiting.</h2><p>Save the pieces you can’t stop thinking about.</p></div>}</section>;
}
function About() {
	return <section className="about"><span className="eyebrow">THE ARKAN POINT OF VIEW</span><h1>Objects with<br /><i>intention.</i></h1><div className="about-copy"><p>ARKAN is a modern tech store for people who care about the details. We curate tools that earn their place in your life through thoughtful design, honest utility, and a little bit of joy.</p><p>From the first click to the last charge, every object should feel like it belongs.</p></div><div className="about-number">04<br /><small>EST. 2024</small></div></section>;
}

function Dashboard({ products, cartCount }: { products: Product[]; cartCount: number }) {
	const popular = products.slice(0, 3);
	return (
		<section className="dashboard min-h-screen antialiased">
			<div className="dashboard-head"><div><span className="eyebrow">ARKAN STORE / OVERVIEW</span><h1>Good morning,<br /><i>store team.</i></h1></div><button className="primary">Export report ↗</button></div>
			<div className="kpi-grid"><div className="kpi"><span>Gross revenue</span><strong>$24,450</strong><b className="positive">↗ 14.9%</b></div><div className="kpi"><span>Orders this month</span><strong>{cartCount + 684}</strong><b className="positive">↗ 8.6%</b></div><div className="kpi"><span>Repeat purchase rate</span><strong>75.12%</strong><b className="positive">↗ 25.4%</b></div><div className="kpi"><span>Conversion rate</span><strong>32.65%</strong><b className="negative">↘ 12.42%</b></div></div>
			<div className="dashboard-grid"><section className="panel performance"><div className="panel-title"><h2>Performance</h2><span>Last 7 days⌄</span></div><div className="chart"><div className="chart-line line-one"></div><div className="chart-line line-two"></div><div className="chart-bars"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div></div><div className="chart-labels"><span>Sep 07</span><span>Sep 09</span><span>Sep 11</span><span>Sep 13</span></div></section><section className="panel"><div className="panel-title"><h2>Popular products</h2><button>View all ↗</button></div>{popular.map(product => <div className="dashboard-product" key={product.id}><img src={product.thumbnail} alt="" /><span>{product.title}<small>{product.category}</small></span><b>{product.price.toLocaleString()} sales</b></div>)}</section><section className="panel orders"><div className="panel-title"><h2>Recent orders</h2><button>View all ↗</button></div><div className="order-row heading"><span>Product</span><span>Customer</span><span>Date</span><span>Status</span></div>{popular.map((product, index) => <div className="order-row" key={product.id}><span>{product.title}</span><span>{['Mina R.', 'James W.', 'Noah P.'][index]}</span><span>2{index} Jun 2024</span><b className={index === 1 ? 'status shipped' : 'status pending'}>{index === 1 ? 'Shipped' : 'Pending'}</b></div>)}</section><section className="panel customers"><div className="panel-title"><h2>Top customers</h2><button>...</button></div>{['Mina Rivers', 'James Wilson', 'Noah Peters'].map((name, index) => <div className="customer" key={name}><span className="avatar">{name[0]}</span><span>{name}<small>{12 - index * 2} orders</small></span><button>View</button></div>)}</section></div>
		</section>
	);
}

const root = document.getElementById('root');
if (!root) throw new Error('Root element not found');
createRoot(root).render(<App />);
