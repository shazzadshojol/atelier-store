import ProductImage from './ProductImage'
import { formatPrice } from '../utils/currency'

export default function ProductCard({ product, saved, bagQuantity, onToggleSaved, onAddToBag, onOpenDetails }) {
  const savedLabel = `Save ${product.name} for later`

  return (
    <article className="product">
      <div className="product-image" style={{ backgroundColor: product.color }}>
        <button className="product-image-trigger" onClick={() => onOpenDetails(product)} aria-label={`View details for ${product.name}`}>
          <ProductImage product={product} loading="lazy" decorative />
        </button>
        <button className="save-product" onClick={() => onToggleSaved(product.id)} aria-label={savedLabel} aria-pressed={saved}>
          {saved ? '♥' : '♡'}
        </button>
        <button className="add-product" onClick={() => onAddToBag(product)} aria-label={`Add ${product.name} to bag`}>Add to bag <span aria-hidden="true">+</span></button>
      </div>
      <div className="product-info">
        <div>
          <small>{product.category}</small>
          <h3><button className="product-detail-trigger" onClick={() => onOpenDetails(product)}>{product.name}</button></h3>
          {bagQuantity > 0 && <small className="product-in-bag">In bag: {bagQuantity}</small>}
        </div>
        <span>{formatPrice(product.price)}</span>
      </div>
    </article>
  )
}
