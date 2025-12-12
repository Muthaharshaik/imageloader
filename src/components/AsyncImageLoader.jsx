import { createElement, useEffect, useState, useRef } from "react";

export function AsyncImageLoader({imageUrl, fallbackUrl, altText, maxRetries = 3, onClick}) {
    //State Management for storing the url, status and reference
    const [currentUrl, setCurrentUrl] = useState(null);
    const [status, setStatus] = useState("loading");
    const [debugInfo, setDebugInfo] = useState(null)
    const retryCount = useRef(0);
    const timeoutRef = useRef(null)

    //Side Effect
    useEffect(()=> {
        setStatus('loading');
        setCurrentUrl(null);
        setDebugInfo(null)
        retryCount.current = 0;

        if (!imageUrl || imageUrl.trim() === '') {
            setDebugInfo({error: "Empty URL", url: imageUrl})
            setStatus("error")
            setCurrentUrl(fallbackUrl || null)
            return;
        }

        //Main Logic to render the image if it is loaded.
        const imageLoad = (url, attempt) => {
            const img = new Image();
            const startTime = Date.now();
            
            img.onload = () => {
                const loadTime = Date.now() - startTime
                setDebugInfo({
                    success: true,  // ✅ Fixed typo (was "sucess")
                    loadTime: loadTime,
                    attempt: attempt,
                    dimensions: img.naturalWidth + 'x' + img.naturalHeight
                })
                setStatus("loaded");
                setCurrentUrl(url)
            }
            
            img.onerror = (event) => {
                const loadTime = Date.now() - startTime;
                const errorInfo = {
                    attempt: attempt,
                    loadTime: loadTime + "ms",
                    url: url,
                    length: url.length,
                    event: event.type,
                    possibleCauses: []
                }
                
                //possible errors
                if (url.length > 2000) {
                    errorInfo.possibleCauses.push(`URL too Long ${url.length} chars`)
                }
                if (loadTime > 9000) {
                    errorInfo.possibleCauses.push("Timeout, server is too slow")
                }
                
                console.error(`Image Failed to Load`, errorInfo);
                
                if (retryCount.current < maxRetries) {
                    retryCount.current += 1;
                    const retryUrl = imageUrl + (imageUrl.includes("?") ? "&" : "?") + 
                                    "retry=" + retryCount.current + "&t=" + Date.now();
                    timeoutRef.current = setTimeout(() => {
                        imageLoad(retryUrl, retryCount.current + 1);
                    }, 1500)
                } else {
                    console.error("All retries exhausted:", errorInfo)
                    setDebugInfo(errorInfo)
                    setStatus("error")
                    setCurrentUrl(fallbackUrl || null);
                }
            }
            
            img.src = url;
        }

        //First time loading, first attempt
        imageLoad(imageUrl, 1)

        //cleanup function
        return () => {
            if (timeoutRef.current) {
                clearTimeout(timeoutRef.current)
            }
        }

    }, [imageUrl, fallbackUrl, maxRetries])


    // 1️⃣ LOADING UI (NO IMG RENDERED)
    if (status === "loading") {
        return (
            <div style={{ 
                padding: "20px", 
                textAlign: "center",
                color: "#666",
                backgroundColor: "#f5f5f5",
                borderRadius: "4px"
            }}>
                Loading image...
            </div>
        );
    }

    // 2️⃣ ERROR UI (NO IMG RENDERED)
    if (status === "error" && !currentUrl) {
        return (
            <div style={{ 
                padding: "20px", 
                textAlign: "center",
                color: "#dc3545",
                backgroundColor: "#ffe6e6",
                borderRadius: "4px"
            }}>
                Unable to load image
                {debugInfo && debugInfo.possibleCauses && debugInfo.possibleCauses.length > 0 && (
                    <div style={{ marginTop: "10px", fontSize: "12px" }}>
                        <strong>Possible causes:</strong>
                        <ul style={{ textAlign: "left", display: "inline-block", marginTop: "5px" }}>
                            {debugInfo.possibleCauses.map((cause, i) => (
                                <li key={i}>{cause}</li>
                            ))}
                        </ul>
                    </div>
                )}
            </div>
        );
    }

    // 3️⃣ SUCCESS - Render the image
    return (
        <img
            src={currentUrl}
            alt={altText || "Image"}
            onClick={onClick}
            style={{ 
                width: "100%", 
                height: "auto", 
                display: "block",
                backgroundColor: "#fff",
                border: "1px solid #e0e0e0"
            }}
        />
    );
}