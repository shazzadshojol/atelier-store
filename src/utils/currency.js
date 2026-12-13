const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

export const formatPrice = (amount) => usd.format(amount)

export const sumPrices = (items) => items.reduce((cents, item) => cents + Math.round(item.price * 100), 0) / 100
export const linePrice = (price, quantity) => Math.round(price * 100) * quantity / 100
