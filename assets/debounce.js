// Latest-only delayed work. The immediate path cancels stale scheduled work.
export function latestTask(fn,delay=180,schedule=setTimeout,cancel=clearTimeout){
 let timer=null;
 const clear=()=>{if(timer!==null){cancel(timer);timer=null;}};
 return {defer(...args){clear();timer=schedule(()=>{timer=null;fn(...args);},delay);},run(...args){clear();return fn(...args);},clear};
}
