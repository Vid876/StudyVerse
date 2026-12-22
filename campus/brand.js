'use strict'
;(()=>{
  const footer=document.getElementById('siteFooter')
  if(!footer)return
  footer.innerHTML=`<div class="svFootInner">
    <section class="svAbout"><a class="svWord" href="/"><img src="/studyverse.svg" width="43" height="43" alt="">StudyVerse</a>
    <p>A virtual campus for quizzes, group study and independent practice. Learn together from Class 6 through college.</p></section>
    <section><h2>Learn</h2><a href="/#rooms">Study rooms</a><a href="/#practice">Maths practice</a><a href="/#books">E-books</a><a href="/#plans">Plans &amp; pricing</a></section>
    <section><h2>Company</h2><a href="/careers">Careers</a><a href="/blog">Blog</a><a href="/privacy.html">Privacy</a></section>
    <section><h2>Contact</h2><p>Vidya Chauhan</p>
      <a href="mailto:vidyachauhan687@gmail.com">vidyachauhan687@gmail.com</a>
      <a class="svPhone" href="tel:+919305793685">+91 9305793685</a>
      <a class="svPhone" href="tel:+919582119305">+91 9582119305</a>
    </section>
  </div><div class="svCopyright">© ${new Date().getFullYear()} StudyVerse. All rights reserved.</div>`
})()
