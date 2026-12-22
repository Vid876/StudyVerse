# StudyVerse की कमाई का पहला मॉडल

चार दोस्तों को एक साथ खेलना मुफ़्त मिलता है। परिवार को Plus में तीन सुविधाएँ मिलती हैं जिनका इस्तेमाल वे परीक्षा की तैयारी में बार-बार कर सकते हैं। दस सवालों का अभ्यास, सात दिन की skill report और पिछली गलतियों के हल। चुनी हुई study guides भी pass के दौरान बिना points खर्च किए खुलती हैं।

## Student से payment तक

```mermaid
flowchart TD
  A["Blog, friend invite या class challenge"] --> B["Free signup और 4-player room"]
  B --> C["अपनी class के 3 maths questions"]
  C --> D["Score और हर सवाल का हल"]
  D --> E{"परिवार को और अभ्यास चाहिए?"}
  E -->|अभी नहीं| B
  E -->|हाँ| F["30 दिन ₹99 या 90 दिन ₹249"]
  F --> G["Adult review और UPI payment"]
  G --> H["12 अंकों का UTR जमा करें"]
  H --> I{"बैंक में सही credit और UTR मिले?"}
  I -->|नहीं| J["Correction माँगें या unpaid request बंद करें"]
  J -->|सही UTR| H
  I -->|हाँ| K["एक receipt और एक सक्रिय pass"]
  K --> L["10 सवाल, 7 दिन की report, guides"]
  L --> M["समय पूरा होने पर चाहें तो नया pass लें"]
```

## कौन क्या खरीदेगा

| विकल्प | कीमत | इस्तेमाल |
|---|---:|---|
| Free | ₹0 | दोस्तों के साथ rooms, solo games, 3-question checks और points से guides |
| Plus 30 | ₹99 | 30 दिन के लिए बड़े maths tests, गलतियों की review, printable report और चुनी हुई guides |
| Plus 90 | ₹249 | वही सुविधाएँ 90 दिन, तीन छोटे passes के ₹297 से ₹48 कम |

दोनों paid passes में भुगतान एक बार होता है। समय approval से शुरू होता है। पूरा होने पर दोबारा खरीदना वैकल्पिक है। कोई auto-debit नहीं है। माता-पिता से approval की घोषणा ली जाती है। ऐप अपने आप अभिभावक की पहचान नहीं जाँचता।

## आपके खाते में रकम और dashboard में उसकी गिनती

1. परिवार [StudyVerse Plus](https://studyverse-self.vercel.app/#plans) पर pass चुने। 18 साल से कम उम्र के विद्यार्थी अपने parent या guardian से payment करवाएँ।
2. QR या Open UPI app से परिवार भुगतान शुरू करे। ऐप न खुले तो Copy UPI ID उपलब्ध है। परिवार UPI ऐप में payee और रकम मिलाए। गलत नाम या रकम दिखे तो भुगतान रोकें।
3. बैंक से जुड़े UPI ऐप में transfer पूरा होता है। StudyVerse में सिर्फ 12 अंकों का UTR जमा करें। Pending order या UTR जमा होने से revenue नहीं जुड़ता।
4. [Admin](https://studyverse-self.vercel.app/admin) खोलें। **Subscriptions → Review** चुनें। अपने receiving account में credit की तारीख, रकम और UTR जाँचें। Order note उपलब्ध हो तो उसे भी मिलाएँ। Screenshot पर अकेले भरोसा न करें। सही credit मिलने पर बैंक का UTR और रकम दर्ज करें और **Record receipt & activate** दबाएँ।
5. UTR गलत है तो **Request correction** चुनें। दोबारा पैसा न मँगाएँ। भुगतान नहीं आया हो और जाँच हो चुकी हो तो **Decline unpaid order** चुनें। एक receipt दोबारा स्वीकार नहीं होगी।
6. **Revenue** में verified payments, active paid passes, दोनों plans की बिक्री और refunds मिलेंगे। **Record other income** में Plus की रकम दोबारा न डालें। **Record refund** तभी चुनें जब आपने बैंक या UPI के जरिए पूरी रकम वापस कर दी हो। यह विकल्प refund का हिसाब दर्ज करता है और उस pass का access बंद करता है।
7. परिवार **Refresh status** से बदलाव देखे। **Maths practice** में report खुलेगी। सात दिन की report केवल जमा किए maths sets पर आधारित है। अन्य games के demo points अलग हैं।

रकम की पुष्टि अभी मैन्युअल है। Automatic reconciliation के लिए आगे payment provider से verified status जोड़ना होगा। [Google Pay की payment status guidance](https://developers.google.com/pay/india/api/android/in-app-payments) भी भुगतान और रकम की अलग से जाँच बताती है।

## उदाहरण से हिसाब समझें

एक महीने में 50 छोटे passes × ₹99 = ₹4,950 और 20 बड़े passes × ₹249 = ₹4,980। कुल प्राप्ति ₹9,930 होगी। अगर एक ₹99 का refund हो और खर्च ₹2,000 हो तो टैक्स से पहले ₹7,831 बचेंगे। ये काल्पनिक संख्याएँ हैं। 90 दिन की बिक्री सिर्फ भुगतान के महीने में गिनी गई है।

**Admin → Revenue → Plan a month** में अपने अनुमान बदलकर देखें। इससे वास्तविक receipts पर असर नहीं पड़ता।

## पहले चार हफ्तों का प्रयोग

- पहले सप्ताह Classes 6–8, 9–10 और 11–12 के लिए एक-एक maths puzzle blog में publish करें। हर puzzle का पूरा हल और free practice तक पहुँचने का तरीका दें।
- दूसरे सप्ताह एक कक्षा के चार विद्यार्थियों का एक group बनाएँ। देखें कि वे कमरे में कितनी आसानी से जुड़ते हैं और maths check पूरा कर पाते हैं या नहीं।
- तीसरे सप्ताह परिवारों को sample weekly report समझाएँ। उनके लिए कौन-सी गलती दोबारा समझना सबसे उपयोगी है, यह पूछें।
- चौथे सप्ताह requests, verified orders, refunds और repeat purchase देखें। बहुत से अधूरे orders हों तो पहले payment की मुश्किल समझें। कीमत बदलने से पहले एक समय में एक सुधार आजमाएँ।

अभी दायरा school maths पर है। विज्ञान के अभ्यास, exam packs और school licences बाद के विकल्प हैं। वे इस release में बिक्री के लिए उपलब्ध नहीं हैं।
