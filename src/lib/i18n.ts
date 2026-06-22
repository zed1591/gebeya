export type Language = 'en' | 'am'

export const translations = {
  en: {
    // Navigation
    home: 'Home',
    products: 'Products',
    categories: 'Categories',
    cart: 'Cart',
    account: 'Account',
    signIn: 'Sign In',
    signOut: 'Sign Out',

    // Hero
    heroTitle: "Discover Ethiopia's Finest Products",
    heroSubtitle: 'From world-renowned coffee to traditional handicrafts, explore authentic Ethiopian products delivered to your doorstep.',
    shopNow: 'Shop Now',
    browseCategories: 'Browse Categories',

    // Categories
    shopByCategory: 'Shop by Category',
    viewAll: 'View All',

    // Products
    featuredProducts: 'Featured Products',
    allProducts: 'All Products',
    inStock: 'In Stock',
    outOfStock: 'Out of Stock',
    addToCart: 'Add to Cart',
    quantity: 'Quantity',
    price: 'Price',
    description: 'Description',

    // Cart
    shoppingCart: 'Shopping Cart',
    cartEmpty: 'Your Cart is Empty',
    cartEmptyDesc: "Looks like you haven't added any products yet.",
    browseProducts: 'Browse Products',
    subtotal: 'Subtotal',
    delivery: 'Delivery',
    total: 'Total',
    free: 'Free',
    proceedCheckout: 'Proceed to Checkout',
    continueShopping: 'Continue Shopping',
    items: 'items',

    // Checkout
    checkout: 'Checkout',
    deliveryInfo: 'Delivery Information',
    fullName: 'Full Name',
    phoneNumber: 'Phone Number',
    city: 'City',
    address: 'Delivery Address',
    paymentMethod: 'Payment Method',
    cashOnDelivery: 'Cash on Delivery',
    placeOrder: 'Place Order',
    orderSummary: 'Order Summary',

    // Auth
    createAccount: 'Create Account',
    welcomeBack: 'Welcome Back',
    email: 'Email',
    password: 'Password',
    alreadyHaveAccount: 'Already have an account?',
    dontHaveAccount: "Don't have an account?",

    // Account
    myAccount: 'My Account',
    myOrders: 'My Orders',
    profile: 'Profile',
    orderPlaced: 'Order Placed Successfully!',
    noOrders: 'No Orders Yet',

    // Wishlist
    wishlist: 'Wishlist',
    addToWishlist: 'Add to Wishlist',
    removeFromWishlist: 'Remove from Wishlist',

    // Reviews
    reviews: 'Reviews',
    writeReview: 'Write a Review',
    rating: 'Rating',

    // Footer
    footerDesc: "Ethiopia's premier online marketplace. Discover authentic Ethiopian products from coffee to traditional crafts.",
    support: 'Support',
    contactUs: 'Contact Us',
    shippingInfo: 'Shipping Info',
    returns: 'Returns',

    // Misc
    search: 'Search',
    searchProducts: 'Search products...',
    filters: 'Filters',
    clearFilters: 'Clear',
    sortBy: 'Sort by',
    popularity: 'Popularity',
    priceLowHigh: 'Price: Low to High',
    priceHighLow: 'Price: High to Low',
    newest: 'Newest',
  },
  am: {
    // Navigation
    home: 'መነሻ',
    products: 'ምርቶች',
    categories: 'ምድቦች',
    cart: 'የግዢ ጋዜጣ',
    account: 'መለያ',
    signIn: 'ግባ',
    signOut: 'ውጣ',

    // Hero
    heroTitle: 'የኢትዮጵያን ምርቶች ያግኙ',
    heroSubtitle: 'ከአለም አቀፍ ቡና እስከ ባህላዊ እደ ጥበብ ድርጊቶች፣ ዕውነተኛ የኢትዮጵያ ምርቶችን ያግኙ።',
    shopNow: 'አሁን ይግዙ',
    browseCategories: 'ምድቦችን ይመልከቱ',

    // Categories
    shopByCategory: 'በምድብ ይግዙ',
    viewAll: 'ሁሉንም ይመልከቱ',

    // Products
    featuredProducts: 'ተመራጭ ምርቶች',
    allProducts: 'ሁሉም ምርቶች',
    inStock: 'አለ',
    outOfStock: 'የጠፋ',
    addToCart: 'ወደ ጋዜጣ አክል',
    quantity: 'ብዛት',
    price: 'ዋጋ',
    description: 'መግለጫ',

    // Cart
    shoppingCart: 'የግዢ ጋዜጣ',
    cartEmpty: 'የግዢ ጋዜጣዎ ባዶ ነው',
    cartEmptyDesc: 'ይመስላል እስካሁን ምንም ምርቶች አልተጨሙሩም።',
    browseProducts: 'ምርቶችን ይመልከቱ',
    subtotal: 'ጠቅላላ',
    delivery: 'መላኪያ',
    total: 'ድርሻ',
    free: 'ነጻ',
    proceedCheckout: 'ወደ ክፍያ ቀጥል',
    continueShopping: 'መግዢ ቀጥል',
    items: 'እቃዎች',

    // Checkout
    checkout: 'ክፍያ',
    deliveryInfo: 'የማስተላለፊያ መረጃ',
    fullName: 'ሙሉ ስም',
    phoneNumber: 'ስልክ ቁጥር',
    city: 'ከተማ',
    address: 'የቤት አድራሻ',
    paymentMethod: 'የክፍያ ዘዴ',
    cashOnDelivery: 'በማስተላለፊያ ብር',
    placeOrder: 'ትዕዛዝ አስቀምጥ',
    orderSummary: 'የትዕዛዝ ማጠቃለያ',

    // Auth
    createAccount: 'መለያ ፍጠር',
    welcomeBack: 'እንኳን ደህና መጡ',
    email: 'ኢሜይል',
    password: 'የይለፍ ቃል',
    alreadyHaveAccount: 'መለያ አለዎት?',
    dontHaveAccount: 'መለያ የሎትም?',

    // Account
    myAccount: 'መለያዬ',
    myOrders: 'ትዕዛዞቼ',
    profile: 'ገጽታ',
    orderPlaced: 'ትዕዛዝ በተሳካ ሁኔታ ተቀምጧል!',
    noOrders: 'እስካሁን ትዕዛዝ የለም',

    // Wishlist
    wishlist: 'የምፈልገው',
    addToWishlist: 'ወደ ፍላጎት አክል',
    removeFromWishlist: 'ከፍላጎት አስወግድ',

    // Reviews
    reviews: 'አስተያየቶች',
    writeReview: 'አስተያየት ጻፍ',
    rating: 'ደረጃ',

    // Footer
    footerDesc: 'የኢትዮጵያ ቀዳሚ የመስመር ላይ ገበያ። ከቡና እስከ ባህላዊ እደ ጥበብ ድርጊቶች ዕውነተኛ የኢትዮጵያ ምርቶችን ያግኙ።',
    support: 'ድጋፍ',
    contactUs: 'አግኙን',
    shippingInfo: 'የመላኪያ መረጃ',
    returns: 'መመለሻ',

    // Misc
    search: 'ፈልግ',
    searchProducts: 'ምርቶችን ፈልግ...',
    filters: 'ማጣሪያዎች',
    clearFilters: 'አጽዳ',
    sortBy: 'ተለይ',
    popularity: 'ተወዳጽነት',
    priceLowHigh: 'ዋጋ፡ ዝቅት ወደ ከፍተ',
    priceHighLow: 'ዋጋ፡ ከፍተ ወደ ዝቅት',
    newest: 'አዲስ',
  }
}

export function useTranslation(lang: Language) {
  return translations[lang]
}
