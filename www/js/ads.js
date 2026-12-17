/* Publicidad: en el celular usa AdMob (plugin @capacitor-community/admob).
   En la web, o si AdMob falla, el juego muestra un anuncio simulado.
   IDs de PRUEBA de Google: reemplazar por los reales antes de publicar. */
window.NativeAds=(()=>{
  const C=window.Capacitor,A=C&&C.isNativePlatform&&C.isNativePlatform()&&C.Plugins&&C.Plugins.AdMob;
  const IOS=!!(C&&C.getPlatform&&C.getPlatform()==="ios");
  const IDS=IOS?{rewarded:"ca-app-pub-3940256099942544/1712485313",interstitial:"ca-app-pub-3940256099942544/4411468910"}
              :{rewarded:"ca-app-pub-3940256099942544/5224354917",interstitial:"ca-app-pub-3940256099942544/1033173712"};
  const TESTING=true;
  let ready=false;
  const NPA=()=>{const a=window.AD_AGE||0;return !a||a<16}; // menores o edad desconocida: sin anuncios personalizados
  async function init(){
    if(!A)return;
    try{
      const age=window.AD_AGE||0,kid=!age||age<13,teen=!age||age<16;
      await A.initialize({initializeForTesting:TESTING,tagForChildDirectedTreatment:kid,tagForUnderAgeOfConsent:teen,maxAdContentRating:kid?"General":"Teen"});
      // Aviso de consentimiento (Europa y Reino Unido): se muestra solo si Google lo pide
      try{const info=await A.requestConsentInfo();if(info.isConsentFormAvailable&&info.status==="REQUIRED")await A.showConsentForm()}catch(e){}
      ready=true;
    }catch(e){ready=false}
  }
  async function show(kind){
    try{
      if(kind==="interstitial"){await A.prepareInterstitial({adId:IDS.interstitial,isTesting:TESTING,npa:NPA()});await A.showInterstitial();return true}
      await A.prepareRewardVideoAd({adId:IDS.rewarded,isTesting:TESTING,npa:NPA()});
      const reward=await A.showRewardVideoAd();
      return !!reward;
    }catch(e){return false}
  }
  return{init,show,get ready(){return ready}};
})();
