import { createElement } from "react";
import { AsyncImageLoader } from "./components/AsyncImageLoader";

export function SmartImageLoader(props) {
   const imageUrl = props.imageUrl?.value || '';
   const fallbackUrl = props.fallbackUrl?.value || '';
   const altText = props.altText?.value || 'Image';
   const maxRetries = Math.max(0, Math.min(10, props.maxRetries || 3));

   // Handle onclick action with error handling
   const handleOnclick = (e) => {
      if (props.onClick?.canExecute) {
          try {
              props.onClick.execute();
          } catch (error) {
              if (process.env.NODE_ENV === 'development') {
                  console.error('[SmartImageLoader] Action execution failed:', error);
              }
          }
      }
   }

   return (
       <AsyncImageLoader
         imageUrl={imageUrl}
         fallbackUrl={fallbackUrl}
         altText={altText}
         maxRetries={maxRetries}
         onClick={props.onClick?.canExecute ? handleOnclick : undefined}
         className={props.name || ''}
         loadingTimeout={10000}
         showRetryButton={true}
       />
   )
}