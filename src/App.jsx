import { useEffect, useMemo, useRef, useState } from 'react'
import { categories, products } from './data/catalog'
import ProductCard from './components/ProductCard'
import ProductImage from './components/ProductImage'
import { formatPrice, linePrice, sumPrices } from './utils/currency'
import './App.css'


function App() {
  const [category, setCategory] = useState('All')
  const allCategories = useRef(null)
  const [query, setQuery] = useState('')
  const searchInput = useRef(null)
  const [sort, setSort] = useState('featured')
  const [maxPrice, setMaxPrice] = useState('all')
  const priceFilter = useRef(null)
  const [showSaved, setShowSaved] = useState(false)
  const savedFilter = useRef(null)
  const [savedIds, setSavedIds] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('atelier-saved') || '[]')
      return Array.isArray(saved) ? [...new Set(saved.filter((id) => products.some((product) => product.id === id)))] : []
    } catch { return [] }
  })
  useEffect(() => {
    try { localStorage.setItem('atelier-saved', JSON.stringify(savedIds)) } catch { /* Keep saved items for this session. */ }
  }, [savedIds])
  const toggleSaved = (id) => setSavedIds((current) => current.includes(id) ? current.filter((savedId) => savedId !== id) : [...current, id])
  const toggleSavedFromCard = (id) => {
    if (showSaved && savedIds.includes(id)) savedFilter.current?.focus()
    toggleSaved(id)
  }
  const [cart, setCart] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('atelier-bag') || '[]')
      return Array.isArray(saved) ? saved.map((id) => products.find((product) => product.id === id)).filter(Boolean) : []
    } catch {
      return []
    }
  })
  useEffect(() => {
    try {
      localStorage.setItem('atelier-bag', JSON.stringify(cart.map((item) => item.id)))
    } catch {
      // Keep the bag available for the current session if storage is unavailable.
    }
  }, [cart])
  useEffect(() => {
    const syncSavedState = (event) => {
      try {
        if (event.storageArea !== localStorage) return
      } catch {
        return
      }
      if (event.key === 'atelier-bag' || event.key === null) {
        try {
          // Read the current value: a newer change may have arrived since this event was queued.
          const ids = JSON.parse(localStorage.getItem('atelier-bag') || '[]')
          if (Array.isArray(ids)) setCart(ids.map((id) => products.find((product) => product.id === id)).filter(Boolean))
        } catch { /* Keep the current bag if its stored value is unavailable. */ }
      }
      if (event.key === 'atelier-saved' || event.key === null) {
        try {
          const ids = JSON.parse(localStorage.getItem('atelier-saved') || '[]')
          if (Array.isArray(ids)) setSavedIds([...new Set(ids.filter((id) => products.some((product) => product.id === id)))])
        } catch { /* Keep the current saved list if its stored value is unavailable. */ }
      }
    }
    window.addEventListener('storage', syncSavedState)
    return () => window.removeEventListener('storage', syncSavedState)
  }, [])
  const [selectedProduct, setSelectedProduct] = useState(null)
  const [detailQuantity, setDetailQuantity] = useState(1)
  const productOpener = useRef(null)
  const openProduct = (product) => {
    productOpener.current = document.activeElement
    setDetailQuantity(1)
    setSelectedProduct(product)
  }
  const restoreProductFocus = () => {
    if (!productDialog.current?.open && !bagDialog.current?.open && !productOpener.current?.isConnected) {
      savedFilter.current?.focus()
    }
  }
  const productDialog = useRef(null)
  useEffect(() => {
    const dialog = productDialog.current
    if (selectedProduct && !dialog.open) dialog.showModal()
    if (!selectedProduct && dialog.open) dialog.close()
    return () => { if (dialog.open) dialog.close() }
  }, [selectedProduct])
  const [removedItem, setRemovedItem] = useState(null)
  const undoButton = useRef(null)
  const bagHeading = useRef(null)
  useEffect(() => {
    if (removedItem) undoButton.current?.focus()
  }, [removedItem])
  const [cartOpen, setCartOpen] = useState(false)
  useEffect(() => {
    document.title = selectedProduct
      ? `${selectedProduct.name} | Atelier`
      : cartOpen ? 'Your bag | Atelier' : 'Atelier | Objects for everyday living'
    return () => { document.title = 'Atelier | Objects for everyday living' }
  }, [selectedProduct, cartOpen])
  const bagButton = useRef(null)
  const [bagMessage, setBagMessage] = useState(null)
  const bagMessageTimer = useRef(null)
  const bagFeedback = useRef(null)
  const bagMessageSequence = useRef(0)
  useEffect(() => () => clearTimeout(bagMessageTimer.current), [])
  const scheduleBagMessageDismissal = () => {
    clearTimeout(bagMessageTimer.current)
    if (bagFeedback.current?.matches(':hover') || bagFeedback.current?.contains(document.activeElement)) return
    bagMessageTimer.current = setTimeout(() => setBagMessage(null), 6000)
  }
  const addToBag = (item) => {
    setCart((current) => [...current, item])
    setBagMessage({ id: ++bagMessageSequence.current, text: `${item.name} added to your bag.` })
    scheduleBagMessageDismissal()
  }
  const openBag = () => {
    clearTimeout(bagMessageTimer.current)
    setBagMessage(null)
    setCartOpen(true)
  }
  const bagDialog = useRef(null)
  useEffect(() => {
    const dialog = bagDialog.current
    if (cartOpen && !dialog.open) dialog.showModal()
    if (!cartOpen && dialog.open) dialog.close()
    return () => { if (dialog.open) dialog.close() }
  }, [cartOpen])
  const matchingProducts = useMemo(() => {
    const searchTerms = query.toLowerCase().trim().split(/\s+/).filter(Boolean)
    return products.filter((product) =>
      (maxPrice === 'all' || product.price <= Number(maxPrice)) &&
      (!showSaved || savedIds.includes(product.id)) &&
      searchTerms.every((term) => `${product.name} ${product.category} ${product.description}`.toLowerCase().includes(term)),
    )
  }, [query, showSaved, savedIds, maxPrice])
  const visible = useMemo(() => {
    const matches = matchingProducts.filter((product) => category === 'All' || product.category === category)
    if (sort === 'price-low') return matches.sort((a, b) => a.price - b.price)
    if (sort === 'price-high') return matches.sort((a, b) => b.price - a.price)
    if (sort === 'name-asc') return matches.sort((a, b) => a.name.localeCompare(b.name))
    if (sort === 'name-desc') return matches.sort((a, b) => b.name.localeCompare(a.name))
    return matches
  }, [category, sort, matchingProducts])
  const hasActiveFilters = category !== 'All' || query.trim() !== '' || showSaved || sort !== 'featured' || maxPrice !== 'all'
  const clearFilters = () => {
    setCategory('All')
    setQuery('')
    setSort('featured')
    setMaxPrice('all')
    setShowSaved(false)
    searchInput.current?.focus()
  }
  const total = sumPrices(cart)
  const bagItems = products.map((product) => ({
    ...product,
    quantity: cart.filter((item) => item.id === product.id).length,
  })).filter((item) => item.quantity > 0)
  const changeQuantity = (product, amount) => {
    if (amount < 0 && bagItems.find((item) => item.id === product.id)?.quantity === 1) {
      removeProduct(product.id)
      return
    }
    setCart((current) => {
      if (amount > 0) return [...current, product]
      const index = current.findIndex((item) => item.id === product.id)
      return index < 0 ? current : current.filter((_, itemIndex) => itemIndex !== index)
    })
  }
  const removeProduct = (id, savedForLater = false) => {
    const removed = bagItems.find((item) => item.id === id)
    if (!removed) return
    setRemovedItem({ product: products.find((item) => item.id === id), quantity: removed.quantity, savedForLater })
    setCart((current) => current.filter((item) => item.id !== id))
  }
  const saveBagItem = (id) => {
    setSavedIds((current) => current.includes(id) ? current : [...current, id])
    removeProduct(id, true)
  }
  const restoreProduct = () => {
    if (!removedItem) return
    setCart((current) => [...current, ...Array(removedItem.quantity).fill(removedItem.product)])
    setRemovedItem(null)
    bagHeading.current?.focus()
  }
  return <>
    <a className="skip-link" href="#main-content">Skip to content</a>
    <div className="announcement">Thoughtfully chosen for everyday living <span>✦</span> Discover the collection</div>
    <header className="header"><a className="brand" href="#main-content">ATELIER<span>.</span></a><nav aria-label="Main navigation"><a href="#collection">Shop</a><a href="#story">Our story</a><a href="#newsletter">Journal</a></nav><button ref={bagButton} className="bag" onClick={openBag} aria-label={`Open bag, ${cart.length} ${cart.length === 1 ? 'item' : 'items'}`}>Bag <span>{cart.length}</span></button></header>
    <div ref={bagFeedback} className="bag-feedback" onMouseEnter={() => clearTimeout(bagMessageTimer.current)} onMouseLeave={scheduleBagMessageDismissal}><div role="status" aria-live="polite" aria-atomic="true">{bagMessage && <span key={bagMessage.id}>{bagMessage.text}</span>}</div>{bagMessage && <button onFocus={() => clearTimeout(bagMessageTimer.current)} onBlur={scheduleBagMessageDismissal} onClick={() => { bagButton.current?.focus(); openBag() }}>View bag</button>}</div>
    <main id="main-content" tabIndex={-1}><section className="hero"><div className="hero-copy"><p className="eyebrow">THE ART OF EVERYDAY</p><h1>Objects for a<br/><em>life well lived.</em></h1><p>Beautifully considered essentials, made for the moments that make a home.</p><a className="button" href="#collection">Explore the collection <span>↗</span></a><div className="hero-note"><span>01 / 04</span><span>CURATED WITH CARE</span></div></div><div className="hero-image" role="img" aria-label="A warm, thoughtfully styled living space"><div className="image-caption">MADE TO BE KEPT <span>↘</span></div></div></section>
    <section className="values"><div><span>✳</span><p>Considered design<small>Made to live with</small></p></div><div><span>◇</span><p>Everyday quality<small>Thoughtful details</small></p></div><div><span>↗</span><p>Timeless pieces<small>For years to come</small></p></div></section>
    <section className="collection" id="collection"><div className="section-head"><div><p className="eyebrow">A LITTLE SOMETHING SPECIAL</p><h2>Find your everyday.</h2></div><p>Useful things, beautiful details.<br/>A collection made for living.</p></div><div className="filters" role="group" aria-label="Product categories">{categories.map((item) => <button key={item} ref={item === 'All' ? allCategories : undefined} className={category === item ? 'active' : ''} onClick={() => setCategory(item)} aria-pressed={category === item}>{item} ({item === 'All' ? matchingProducts.length : matchingProducts.filter((product) => product.category === item).length})</button>)}</div><div className="catalog-tools"><label>Search products<input ref={searchInput} type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find an item" /></label><label>Sort by<select value={sort} onChange={(event) => setSort(event.target.value)}><option value="featured">Featured</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option><option value="name-asc">Name: A to Z</option><option value="name-desc">Name: Z to A</option></select></label><label>Price range<select ref={priceFilter} value={maxPrice} onChange={(event) => setMaxPrice(event.target.value)}><option value="all">Any price</option><option value="25">Up to $25</option><option value="40">Up to $40</option><option value="50">Up to $50</option></select></label><button ref={savedFilter} className="saved-filter" aria-pressed={showSaved} onClick={() => setShowSaved((current) => !current)}>Saved ({savedIds.length})</button></div><div className="catalog-summary"><p className="result-count" aria-live="polite">{visible.length} {visible.length === 1 ? 'item' : 'items'}</p>{hasActiveFilters && <button className="clear-filters" onClick={clearFilters}>Clear filters</button>}</div>{visible.length === 0 && <div className="empty-results"><p>{showSaved && savedIds.length === 0 ? 'You have no saved items yet. Select the heart on an item to save it here.' : 'No items match your selection. Try a different search, category, or price range.'}</p>{query.trim() && <button className="clear-filters clear-search" onClick={() => { setQuery(''); searchInput.current?.focus() }}>Clear search</button>}{category !== 'All' && <button className="clear-filters clear-category" onClick={() => { setCategory('All'); allCategories.current?.focus() }}>View all categories</button>}{maxPrice !== 'all' && <button className="clear-filters clear-price" onClick={() => { setMaxPrice('all'); priceFilter.current?.focus() }}>Show any price</button>}{showSaved && <button className="clear-filters clear-saved" onClick={() => { setShowSaved(false); savedFilter.current?.focus() }}>Include unsaved items</button>}<button className="clear-filters" onClick={clearFilters}>View all items</button></div>}<div className="products">{visible.map((product) => <ProductCard key={product.id} product={product} saved={savedIds.includes(product.id)} bagQuantity={cart.filter((item) => item.id === product.id).length} onToggleSaved={toggleSavedFromCard} onAddToBag={addToBag} onOpenDetails={openProduct} />)}</div></section>
    <section className="story" id="story"><p className="eyebrow">A MORE THOUGHTFUL EVERYDAY</p><h2>Less, but better.</h2><p>We believe the things we surround ourselves with should bring a little more intention to every day.</p><a href="#collection">Discover our collection ↗</a></section>
    <section className="newsletter" id="newsletter"><div><p className="eyebrow">NOTES FROM ATELIER</p><h2>Good things, occasionally.</h2><p>New arrivals and inspiration for a more considered life.</p></div><a href="#collection">Explore the collection ↗</a></section></main>
    <footer><a className="brand" href="#main-content">ATELIER<span>.</span></a><p>Thoughtful objects for everyday life.</p><span>© {new Date().getFullYear()} Atelier. All rights reserved.</span></footer>
    <dialog ref={productDialog} onClose={restoreProductFocus} className="product-dialog" aria-labelledby="product-dialog-title" onCancel={(event) => { event.preventDefault(); setSelectedProduct(null) }} onClick={(event) => { if (event.target === event.currentTarget) setSelectedProduct(null) }}>
      {selectedProduct && <div className="product-dialog-content"><button className="product-dialog-close" onClick={() => setSelectedProduct(null)} aria-label="Close product details">×</button><ProductImage product={selectedProduct} /><div className="product-dialog-copy"><p className="eyebrow">{selectedProduct.category}</p><h2 id="product-dialog-title">{selectedProduct.name}</h2><p className="detail-price">{formatPrice(selectedProduct.price)}</p><p className="detail-description">{selectedProduct.description}</p>{cart.some((item) => item.id === selectedProduct.id) && <p className="detail-bag-count">Already in your bag: {cart.filter((item) => item.id === selectedProduct.id).length}</p>}<div className="detail-quantity"><span>Quantity</span><div className="quantity-controls" aria-label={`Quantity for ${selectedProduct.name}`}><button onClick={() => setDetailQuantity((quantity) => Math.max(1, quantity - 1))} disabled={detailQuantity === 1} aria-label="Decrease quantity">−</button><span aria-live="polite">{detailQuantity}</span><button onClick={() => setDetailQuantity((quantity) => Math.min(20, quantity + 1))} disabled={detailQuantity === 20} aria-label="Increase quantity">+</button></div></div><button className="button detail-add" onClick={() => { setCart((current) => [...current, ...Array(detailQuantity).fill(selectedProduct)]); setSelectedProduct(null); openBag() }}>Add to bag · {formatPrice(linePrice(selectedProduct.price, detailQuantity))} <span>↗</span></button><button className="detail-save" aria-label={`Save ${selectedProduct.name} for later`} aria-pressed={savedIds.includes(selectedProduct.id)} onClick={() => toggleSaved(selectedProduct.id)}>{savedIds.includes(selectedProduct.id) ? '♥ Saved to your list' : '♡ Save for later'}</button></div></div>}
    </dialog>
    <dialog ref={bagDialog} className="drawer" aria-labelledby="bag-title" onCancel={(event) => { event.preventDefault(); setCartOpen(false) }} onClick={(event) => { if (event.target === event.currentTarget) setCartOpen(false) }}><div className="drawer-head"><h2 id="bag-title" ref={bagHeading} tabIndex={-1}>Your bag</h2><button onClick={() => setCartOpen(false)} aria-label="Close bag">×</button></div>{removedItem && <div className="bag-notice" role="status"><span>{removedItem.product.name} {removedItem.savedForLater ? 'saved for later' : 'removed'}.</span><div className="bag-notice-actions"><button ref={undoButton} onClick={restoreProduct}>{removedItem.savedForLater ? 'Return to bag' : 'Undo'}</button><button onClick={() => { setRemovedItem(null); bagHeading.current?.focus() }} aria-label="Dismiss bag notification">×</button></div></div>}{cart.length === 0 ? <div className="empty-bag"><p>Your bag is waiting for something special.</p><a href="#collection" onClick={() => setCartOpen(false)}>Explore the collection ↗</a>{savedIds.length > 0 && <a href="#collection" onClick={() => { setCategory('All'); setQuery(''); setMaxPrice('all'); setShowSaved(true); setCartOpen(false) }}>View saved items ({savedIds.length}) ↗</a>}</div> : <><ul className="bag-items">{bagItems.map((item) => <li key={item.id}><ProductImage product={item} decorative /><div className="bag-item-details"><strong>{item.name}</strong><small>{formatPrice(item.price)} each</small><div className="quantity-controls" aria-label={`Quantity for ${item.name}`}><button onClick={() => changeQuantity(item, -1)} aria-label={`Decrease quantity of ${item.name}`}>−</button><span aria-live="polite">{item.quantity}</span><button onClick={() => changeQuantity(item, 1)} aria-label={`Increase quantity of ${item.name}`}>+</button></div></div><div className="bag-item-total"><strong>{formatPrice(linePrice(item.price, item.quantity))}</strong><button onClick={() => saveBagItem(item.id)} aria-label={`Save ${item.name} for later`}>Save for later</button><button onClick={() => removeProduct(item.id)} aria-label={`Remove ${item.name} from bag`}>Remove</button></div></li>)}</ul><div className="subtotal"><span>Subtotal <small>({cart.length} {cart.length === 1 ? 'item' : 'items'})</small></span><strong>{formatPrice(total)}</strong></div><p className="cart-note">Checkout will be available when the store opens.</p></>}</dialog>
  </>
}
export default App
