import Script from "next/script";

/**
 * Google Tag Manager của skv.lighting (cùng mã với web WordPress đang chạy, 26/11) — chỉ gắn ở site chính (`SITE_ENV=chinh`),
 * để lượt xem trên bản thử moi.skv.lighting và máy tính không lẫn vào số liệu thật. Tải sau khi trang tương tác được.
 */
export const GTM_ID = "GTM-NW53C6BK";

export function Gtm() {
  return (
    <>
      <Script id="gtm" strategy="afterInteractive">
        {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${GTM_ID}');`}
      </Script>
      <noscript>
        <iframe src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`} height="0" width="0" style={{ display: "none", visibility: "hidden" }} title="Google Tag Manager" />
      </noscript>
    </>
  );
}
