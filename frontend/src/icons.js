const files = import.meta.glob('./assets/icons/*.svg', { eager: true, query: '?url', import: 'default' })

export const iconUrl = (name) => files[`./assets/icons/${name}`]
