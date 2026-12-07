const listeners = new Set();

export function subscribeToToasts(listener){

    listeners.add(listener);
    return ()=> listeners.delete(listener);
}

export function showToast({type = "error",title,message}) {
    const toast = {
        id: `${Date.now()}-${Math.random()}`,
        type,
        title,
        message
    }
    listeners.forEach((fn)=>fn(toast))
}