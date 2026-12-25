'use strict'
;(()=>{
  const footer=document.getElementById('siteFooter')
  if(!footer)return
  footer.lang='en'
  footer.innerHTML=`<div class="svFootInner">
    <section class="svAbout"><a class="svWord" href="/"><img src="/campus/StepByStepStudy-transparent.png" width="192" height="128" alt="StepByStepStudy"></a>
    <p>Learn with friends through quizzes and study rooms, from Class 6 to college.</p></section>
    <section class="svGroup"><h2>Learn</h2>
      <div class="svLinks" id="svLearn"><a href="/#rooms">Study rooms</a><a href="/#practice">Maths practice</a><a href="/#books">E-books</a><a href="/#plans">Plans &amp; pricing</a></div>
    </section>
    <section class="svGroup"><h2>Company</h2>
      <div class="svLinks" id="svCompany"><a href="/careers">Careers</a><a href="/blog">Study blog</a><a href="/privacy.html">Privacy</a></div>
    </section>
    <section class="svGroup"><h2>Contact</h2>
      <div class="svLinks" id="svContact"><p>Vidya Chauhan</p>
      <a href="mailto:vidyachauhan687@gmail.com">vidyachauhan687@gmail.com</a>
      <a class="svPhone" href="tel:+919305793685">+91 9305793685</a>
      <a class="svPhone" href="tel:+919582119305">+91 9582119305</a></div>
    </section>
  </div><div class="svCopyright">© ${new Date().getFullYear()} StepByStepStudy. All rights reserved.</div>`

  const mobile=window.matchMedia('(max-width: 720px)')
  for(const panel of footer.querySelectorAll('.svLinks')){
    const heading=panel.previousElementSibling
    const toggle=document.createElement('button')
    toggle.type='button'
    toggle.textContent=heading.textContent
    toggle.setAttribute('aria-controls',panel.id)
    toggle.setAttribute('aria-expanded','false')
    toggle.onclick=()=>{
      panel.hidden=!panel.hidden
      toggle.setAttribute('aria-expanded',String(!panel.hidden))
      if(!panel.hidden)panel.parentElement.scrollIntoView({block:'nearest'})
    }
    function layout(){
      if(mobile.matches)heading.replaceChildren(toggle)
      else heading.textContent=toggle.textContent
      panel.hidden=mobile.matches&&toggle.getAttribute('aria-expanded')==='false'
    }
    layout()
    mobile.addEventListener('change',layout)
  }
})()
