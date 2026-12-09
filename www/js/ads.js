/* Publicidad: en el celular usa AdMob (plugin @capacitor-community/admob).
   En la web, o si AdMob falla, el juego muestra un anuncio simulado.
   IDs de PRUEBA de Google: reemplazar por los reales antes de publicar. */
window.NativeAds=(()=>{
  const C=window.Capacitor,A=C&&C.isNativePlatform&&C.isNativePlatform()&&C.Plugins&&C.Plugins.AdMob;
  const IDS={rewarded:"ca-app-pub-3940256099942544/5224354917",interstitial:"ca-app-pub-3940256099942544/1033173712"};
  const TESTING=true;
  let ready=false;
  async function init(){
    if(!A)return;
    try{
      await A.initialize({initializeForTesting:TESTING});
      // Aviso de consentimiento (Europa y Reino Unido): se muestra solo si Google lo pide
      try{const info=await A.requestConsentInfo();if(info.isConsentFormAvailable&&info.status==="REQUIRED")await A.showConsentForm()}catch(e){}
      ready=true;
    }catch(e){ready=false}
  }
  async function show(kind){
    try{
      if(kind==="interstitial"){await A.prepareInterstitial({adId:IDS.interstitial,isTesting:TESTING});await A.showInterstitial();return true}
      await A.prepareRewardVideoAd({adId:IDS.rewarded,isTesting:TESTING});
      const reward=await A.showRewardVideoAd();
      return !!reward;
    }catch(e){return false}
  }
  return{init,show,get ready(){return ready}};
})();
