import { createElement } from "react";
import { AsyncImageLoader } from "./components/AsyncImageLoader";


export function SmartImageLoader(props) {
   const imageUrl = props.imageUrl?.value || '';
   const fallbackUrl = props.fallbackUrl?.value || '';
   const altText = props.altText?.value || 'image cant not be displayed'
   const maxRetries = props.maxRetries?.value


   //Handle onclick action
   const handleOnclick = () => {
      if(props.onClick?.canExecute) {
          props.onClick.execute();
      }
   }

   //passing the props the componenet to handle the main logic
   return(
       <AsyncImageLoader
         imageUrl = {imageUrl}
         fallbackUrl = {fallbackUrl}
         altText = {altText}
         maxRetries = {maxRetries}
         onClick = {props.onClick? handleOnclick : undefined} 
       />
   )
}