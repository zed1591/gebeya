export const breakpoints = {
  mobile: 480,
  tablet: 768,
  desktop: 1024,
  wide: 1280
}

export const mediaQueries = {
  mobile: `@media (max-width: ${breakpoints.mobile}px)`,
  tablet: `@media (max-width: ${breakpoints.tablet}px)`,
  desktop: `@media (min-width: ${breakpoints.desktop}px)`,
  wide: `@media (min-width: ${breakpoints.wide}px)`
}

export const getResponsiveValue = <T,>(mobile: T, tablet: T, desktop: T): T => {
  if (typeof window === 'undefined') return desktop
  
  const width = window.innerWidth
  if (width <= breakpoints.mobile) return mobile
  if (width <= breakpoints.tablet) return tablet
  return desktop
}

export const responsiveStyles = {
  containerPadding: {
    mobile: '1rem',
    tablet: '1.5rem',
    desktop: '2rem'
  },
  gridColumns: {
    mobile: 'repeat(auto-fill, minmax(150px, 1fr))',
    tablet: 'repeat(auto-fill, minmax(200px, 1fr))',
    desktop: 'repeat(auto-fill, minmax(260px, 1fr))'
  }
}
