import { createElement, useEffect, useState, useRef } from "react";

// Production-grade spinner component
const LoadingSpinner = ({ size = 40, color = "#0595DB" }) => (
    <div
        role="status"
        aria-live="polite"
        aria-label="Loading image"
        style={{
            display: "inline-block",
            width: `${size}px`,
            height: `${size}px`,
            border: `3px solid rgba(5, 149, 219, 0.1)`,
            borderTopColor: color,
            borderRadius: "50%",
            animation: "spin 0.8s linear infinite"
        }}
    >
        <span style={{ 
            position: "absolute", 
            width: "1px", 
            height: "1px", 
            padding: 0, 
            margin: "-1px", 
            overflow: "hidden", 
            clip: "rect(0,0,0,0)", 
            whiteSpace: "nowrap", 
            border: 0 
        }}>
            Loading...
        </span>
    </div>
);

// Error icon component
const ErrorIcon = () => (
    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="12" cy="12" r="10" />
        <line x1="12" y1="8" x2="12" y2="12" />
        <line x1="12" y1="16" x2="12.01" y2="16" />
    </svg>
);

export function AsyncImageLoader({
    imageUrl, 
    fallbackUrl, 
    altText = "Image", 
    maxRetries = 3, 
    onClick,
    className = "",
    loadingTimeout = 10000,
    showRetryButton = true,
    customStyles = {}
}) {
    // State Management
    const [currentUrl, setCurrentUrl] = useState(null);
    const [status, setStatus] = useState("loading");
    const [debugInfo, setDebugInfo] = useState(null);
    const [retryAttempt, setRetryAttempt] = useState(0);
    const retryCount = useRef(0);
    const timeoutRef = useRef(null);
    const imgRef = useRef(null);
    const minLoadingTime = useRef(null);

    // Validate maxRetries
    const validMaxRetries = Math.max(0, Math.min(10, maxRetries || 3));

    // Side Effect
    useEffect(() => {
        setStatus('loading');
        setCurrentUrl(null);
        setDebugInfo(null);
        retryCount.current = 0;
        setRetryAttempt(0);

        if (!imageUrl || imageUrl.trim() === '') {
            if (process.env.NODE_ENV === 'development') {
                console.warn('[SmartImageLoader] Empty image URL provided');
            }
            setDebugInfo({ error: "Empty URL", url: imageUrl });
            setStatus("error");
            setCurrentUrl(fallbackUrl || null);
            return;
        }

        // Main Logic to render the image if it is loaded
        const imageLoad = (url, attempt) => {
            const img = new Image();
            imgRef.current = img;
            const startTime = Date.now();
            minLoadingTime.current = startTime;
            
            // Set loading timeout
            const loadTimeout = setTimeout(() => {
                img.onload = null;
                img.onerror = null;
                img.src = '';
                
                const errorInfo = {
                    attempt: attempt,
                    loadTime: loadingTimeout + "ms",
                    url: url,
                    event: "timeout",
                    possibleCauses: ["Request timeout - server took too long to respond"]
                };
                
                handleLoadError(errorInfo, url, attempt);
            }, loadingTimeout);
            
            img.onload = () => {
                clearTimeout(loadTimeout);
                const loadTime = Date.now() - startTime;
                
                // Ensure minimum 300ms loading display for better UX
                const elapsed = Date.now() - minLoadingTime.current;
                const delay = Math.max(0, 300 - elapsed);
                
                setTimeout(() => {
                    if (process.env.NODE_ENV === 'development') {
                        console.log('[SmartImageLoader] Image loaded successfully', {
                            loadTime: loadTime + 'ms',
                            attempt: attempt,
                            dimensions: `${img.naturalWidth}x${img.naturalHeight}`
                        });
                    }
                    
                    setDebugInfo({
                        success: true,
                        loadTime: loadTime,
                        attempt: attempt,
                        dimensions: `${img.naturalWidth}x${img.naturalHeight}`
                    });
                    setStatus("loaded");
                    setCurrentUrl(url);
                }, delay);
            };
            
            img.onerror = (event) => {
                clearTimeout(loadTimeout);
                const loadTime = Date.now() - startTime;
                const errorInfo = {
                    attempt: attempt,
                    loadTime: loadTime + "ms",
                    url: url,
                    length: url.length,
                    event: event.type,
                    possibleCauses: []
                };
                
                // Possible errors
                if (url.length > 2000) {
                    errorInfo.possibleCauses.push(`URL too long (${url.length} chars)`);
                }
                if (!url.startsWith('http') && !url.startsWith('data:') && !url.startsWith('blob:')) {
                    errorInfo.possibleCauses.push("Invalid URL format");
                }
                if (errorInfo.possibleCauses.length === 0) {
                    errorInfo.possibleCauses.push("Image not found or CORS blocked");
                }
                
                handleLoadError(errorInfo, url, attempt);
            };
            
            img.src = url;
        };

        const handleLoadError = (errorInfo, url, attempt) => {
            if (process.env.NODE_ENV === 'development') {
                console.error('[SmartImageLoader] Image failed to load', errorInfo);
            }
            
            if (retryCount.current < validMaxRetries) {
                retryCount.current += 1;
                setRetryAttempt(retryCount.current);
                
                // Add cache-busting parameters
                const retryUrl = imageUrl + 
                    (imageUrl.includes("?") ? "&" : "?") + 
                    `retry=${retryCount.current}&t=${Date.now()}`;
                
                timeoutRef.current = setTimeout(() => {
                    imageLoad(retryUrl, retryCount.current + 1);
                }, 1500);
            } else {
                if (process.env.NODE_ENV === 'development') {
                    console.error('[SmartImageLoader] All retries exhausted', errorInfo);
                }
                setDebugInfo(errorInfo);
                setStatus("error");
                setCurrentUrl(fallbackUrl || null);
            }
        };

        // First time loading, first attempt
        imageLoad(imageUrl, 1);

        // Cleanup function
        return () => {
            if (timeoutRef.current) {
                clearTimeout(timeoutRef.current);
            }
            if (imgRef.current) {
                imgRef.current.onload = null;
                imgRef.current.onerror = null;
                imgRef.current.src = '';
                imgRef.current = null;
            }
        };
    }, [imageUrl, fallbackUrl, validMaxRetries, loadingTimeout]);

    // Manual retry handler
    const handleRetry = () => {
        setStatus('loading');
        setRetryAttempt(0);
        retryCount.current = 0;
        // Trigger re-render by setting a new timestamp
        setDebugInfo({ manualRetry: true, timestamp: Date.now() });
    };

    // Click handler with keyboard support
    const handleClick = (e) => {
        if (onClick) {
            try {
                onClick(e);
            } catch (error) {
                if (process.env.NODE_ENV === 'development') {
                    console.error('[SmartImageLoader] onClick error:', error);
                }
            }
        }
    };

    const handleKeyPress = (e) => {
        if (onClick && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            handleClick(e);
        }
    };

    // Styles
    const containerStyle = {
        position: "relative",
        width: "100%",
        minHeight: "100px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#f8f9fa",
        borderRadius: "4px",
        overflow: "hidden",
        ...customStyles.container
    };

    const loadingContainerStyle = {
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "40px 20px",
        gap: "16px"
    };

    const errorContainerStyle = {
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "40px 20px",
        gap: "16px",
        color: "#dc3545",
        textAlign: "center"
    };

    const retryButtonStyle = {
        padding: "8px 16px",
        backgroundColor: "#0595DB",
        color: "white",
        border: "none",
        borderRadius: "4px",
        cursor: "pointer",
        fontSize: "14px",
        fontWeight: "500",
        transition: "background-color 0.2s",
        marginTop: "8px"
    };

    const imageStyle = {
        width: "100%",
        height: "auto",
        display: "block",
        objectFit: "contain",
        ...(onClick && {
            cursor: "pointer",
            transition: "opacity 0.2s"
        }),
        ...customStyles.image
    };

    // 1️⃣ LOADING UI
    if (status === "loading") {
        return (
            <div style={containerStyle} className={`mx-image-loader ${className}`}>
                <style>{`
                    @keyframes spin {
                        to { transform: rotate(360deg); }
                    }
                `}</style>
                <div style={loadingContainerStyle}>
                    <LoadingSpinner />
                    <div style={{ color: "#6c757d", fontSize: "14px" }}>
                        {retryAttempt > 0 ? 'Retrying...' : 'Loading image...'}
                        {retryAttempt > 0 && (
                            <div style={{ fontSize: "12px", marginTop: "4px", color: "#999" }}>
                                Retry {retryAttempt} of {validMaxRetries}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        );
    }

    // 2️⃣ ERROR UI
    if (status === "error" && !currentUrl) {
        return (
            <div 
                style={containerStyle} 
                className={`mx-image-loader mx-image-loader-error ${className}`}
                role="alert"
                aria-live="assertive"
            >
                <div style={errorContainerStyle}>
                    <ErrorIcon />
                    <div>
                        <div style={{ fontWeight: "600", marginBottom: "8px" }}>
                            Unable to load image
                        </div>
                        {debugInfo && debugInfo.possibleCauses && debugInfo.possibleCauses.length > 0 && (
                            <div style={{ fontSize: "12px", color: "#6c757d", marginTop: "8px" }}>
                                {debugInfo.possibleCauses[0]}
                            </div>
                        )}
                    </div>
                    {showRetryButton && (
                        <button
                            onClick={handleRetry}
                            onMouseOver={(e) => e.target.style.backgroundColor = "#047cc0"}
                            onMouseOut={(e) => e.target.style.backgroundColor = "#0595DB"}
                            style={retryButtonStyle}
                            aria-label="Retry loading image"
                        >
                            Try Again
                        </button>
                    )}
                </div>
            </div>
        );
    }

    // 3️⃣ SUCCESS - Render the image
    return (
        <div style={containerStyle} className={`mx-image-loader mx-image-loader-success ${className}`}>
            <img
                src={currentUrl}
                alt={altText || ""}
                onClick={onClick ? handleClick : undefined}
                onKeyPress={onClick ? handleKeyPress : undefined}
                tabIndex={onClick ? 0 : undefined}
                role={onClick ? "button" : undefined}
                aria-label={onClick ? `${altText || "Image"} - Click to interact` : altText}
                style={imageStyle}
                onMouseOver={onClick ? (e) => e.target.style.opacity = "0.9" : undefined}
                onMouseOut={onClick ? (e) => e.target.style.opacity = "1" : undefined}
            />
        </div>
    );
}