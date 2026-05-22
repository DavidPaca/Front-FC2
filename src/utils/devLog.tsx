const isDevelopment = process.env.NODE_ENV === 'development';

export const devLog = (...args: any) => {
    if (isDevelopment) {
        console.log(...args);
    }
};
export const devGroupStart = (groupTitle:any) => {
    if (isDevelopment) {
        console.groupCollapsed(`[DEV LOG] ${groupTitle}`);
    }
};
export const devGroupEnd = () => {
    if (isDevelopment) {
        console.groupEnd();
    }
};
export const devGroupLogger = (groupTitle:any, details:any) => {
    if (isDevelopment) {
        // 1. Inicia el grupo colapsado
        console.groupCollapsed(`[DEV LOG] ${groupTitle}`);
        
        // 2. Muestra los detalles (props, estados, etc.)
        console.log('Detalles:', details); 
        
        // 3. Cierra el grupo
        console.groupEnd();
    }
};