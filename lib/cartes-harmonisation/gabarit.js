/* Structure de l'outil, reprise de cartes-harmonisation/index.html du dépôt music-tools. */
export const GABARIT = `
  <section class="panel" id="player" aria-label="Carte en cours" tabindex="-1">
    <div class="head">
      <button class="ib round" id="prev" type="button" aria-label="Carte précédente" title="Carte précédente"><span class="ic" data-i="prev"></span></button>
      <div class="ht"><h2 id="cName"></h2><span class="meta" id="cMeta"></span></div>
      <button class="ib round" id="next" type="button" aria-label="Carte suivante" title="Carte suivante"><span class="ic" data-i="next"></span></button>
    </div>
    <div class="tools">
      <span class="pos" id="pos" aria-live="polite"></span>
      <button class="pill" id="filterBtn" type="button" aria-expanded="false" aria-controls="filters"><span class="ic" data-i="filter"></span>Filtrer<b id="fcount" hidden></b></button>
      <button class="pill" id="mastered" type="button" aria-pressed="false"><span class="ic" data-i="check"></span><span id="mLab">Je maîtrise</span></button>
    </div>

    <section class="filters" id="filters" aria-label="Filtres" hidden>
      <div><div class="grp-t" id="moT">Mode</div><div class="chips" id="modes" role="group" aria-labelledby="moT"></div></div>
      <div><div class="grp-t" id="nbT">Nombre d'accords</div><div class="chips" id="nbs" role="group" aria-labelledby="nbT"></div></div>
      <div><div class="grp-t" id="chT">Contient l'accord (tous ceux que tu choisis)</div><div class="chips" id="chords" role="group" aria-labelledby="chT"></div></div>
      <div><div class="grp-t" id="prT">Autres critères</div><div class="chips" id="prog" role="group" aria-labelledby="prT">
        <button class="chip" type="button" id="fEnd" aria-pressed="false">Revient sur le premier accord</button>
        <button class="chip" type="button" id="fTodo" aria-pressed="false">Pas encore maîtrisées</button>
        <button class="chip" type="button" id="fDone" aria-pressed="false">Maîtrisées</button>
      </div></div>
      <div class="frow"><span class="count" id="count" role="status" aria-live="polite"></span><button class="btn sm" id="fReset" type="button">Effacer les filtres</button></div>
    </section>

    <div class="stage">
      <div class="figwrap">
        <div class="fig" id="fig" role="img"></div>
        <p class="legend">Une colonne par accord, les notes du mode de bas en haut. Chiffre <b class="kR">noir</b> : fondamentale. <b class="kT">Rouge</b> : tierce. <b class="kQ">Bleu</b> : quinte. Glisse la carte à gauche ou à droite pour changer de carte.</p>
      </div>

      <div class="side">
        <p class="status" id="status" aria-live="off"></p>

        <div class="voices" id="voices" role="group" aria-label="Les trois voix">
          <div class="vbox" data-v="0">
            <span class="band b0" aria-hidden="true"></span>
            <span class="vname">Grave</span>
            <span class="vnotes" id="vn0"></span>
            <span class="vstate" id="vs0" hidden>à chanter</span>
            <div class="vbtns">
              <button class="ib xs" type="button" data-act="mute" aria-pressed="false" aria-label="Couper la voix grave" title="Couper (pour la chanter)"><span class="ic" data-i="mute"></span></button>
              <button class="ib xs" type="button" data-act="solo" aria-pressed="false" aria-label="Écouter la voix grave seule" title="Écouter seule"><span class="ic" data-i="solo"></span></button>
            </div>
          </div>
          <div class="vbox" data-v="1">
            <span class="band b1" aria-hidden="true"></span>
            <span class="vname">Médiane</span>
            <span class="vnotes" id="vn1"></span>
            <span class="vstate" id="vs1" hidden>à chanter</span>
            <div class="vbtns">
              <button class="ib xs" type="button" data-act="mute" aria-pressed="false" aria-label="Couper la voix médiane" title="Couper (pour la chanter)"><span class="ic" data-i="mute"></span></button>
              <button class="ib xs" type="button" data-act="solo" aria-pressed="false" aria-label="Écouter la voix médiane seule" title="Écouter seule"><span class="ic" data-i="solo"></span></button>
            </div>
          </div>
          <div class="vbox" data-v="2">
            <span class="band b2" aria-hidden="true"></span>
            <span class="vname">Aiguë</span>
            <span class="vnotes" id="vn2"></span>
            <span class="vstate" id="vs2" hidden>à chanter</span>
            <div class="vbtns">
              <button class="ib xs" type="button" data-act="mute" aria-pressed="false" aria-label="Couper la voix aiguë" title="Couper (pour la chanter)"><span class="ic" data-i="mute"></span></button>
              <button class="ib xs" type="button" data-act="solo" aria-pressed="false" aria-label="Écouter la voix aiguë seule" title="Écouter seule"><span class="ic" data-i="solo"></span></button>
            </div>
          </div>
        </div>
        <p class="msg">Coupe une voix pour la chanter toi-même : ses cases sont entourées en pointillés sur la carte.</p>

        <div class="bar" role="toolbar" aria-label="Lecture">
          <button class="ib play" id="playBtn" type="button" aria-label="Écouter les accords" title="Écouter les accords"><span class="ic" data-i="play"></span></button>
          <button class="ib" id="scaleBtn" type="button" aria-pressed="false" title="Écouter la gamme du mode"><span class="ic" data-i="scale"></span>Gamme</button>
          <span class="sepv" aria-hidden="true"></span>
          <button class="ib tg" id="loop" type="button" aria-pressed="true" title="Boucle"><span class="ic" data-i="loop"></span>Boucle</button>
          <button class="ib tg" id="metro" type="button" aria-pressed="true" title="Métronome"><span class="ic" data-i="metro"></span>Métronome</button>
          <button class="ib tg" id="countin" type="button" aria-pressed="true" title="Décompte avant de commencer"><span class="ic" data-i="timer"></span>Décompte</button>
          <button class="ib tg" id="drone" type="button" aria-pressed="false" title="Bourdon sur la tonique"><span class="ic" data-i="drone"></span>Bourdon</button>
          <button class="ib tg" id="guide" type="button" aria-pressed="false" title="Garder la voix coupée en repère très doux"><span class="ic" data-i="soft"></span>Repère</button>
        </div>
        <p class="scaletxt" id="scaleTxt"></p>

        <div class="ctrls">
          <div class="field"><label for="tempo">Tempo</label>
            <div class="stepper"><button class="btn sm" id="tMinus" type="button" aria-label="Plus lent">-</button><input type="number" id="tempo" min="40" max="140" value="60"><button class="btn sm" id="tPlus" type="button" aria-label="Plus rapide">+</button></div></div>
          <div class="field"><label for="bpc">Durée d'un accord</label><select id="bpc"><option value="2">2 temps</option><option value="4">4 temps</option><option value="8">8 temps</option></select></div>
          <div class="field"><label for="tonic">Tonique</label><select id="tonic"></select></div>
          <div class="field"><label for="nota">Notation</label><select id="nota"><option value="fr">Do Ré Mi</option><option value="en">C D E</option></select></div>
          <div class="field"><label for="sound">Son</label><select id="sound"><option value="voice">Voix douce (synthé)</option><option value="piano">Piano</option><option value="flute">Flûte</option></select></div>
        </div>
        <p class="msg" id="audioMsg" role="status" hidden></p>
      </div>
    </div>
  </section>

  <div class="cartes">
    <p class="count" id="count2" role="status" aria-live="polite"></p>
    <div class="list" id="list"></div>
  </div>
`
