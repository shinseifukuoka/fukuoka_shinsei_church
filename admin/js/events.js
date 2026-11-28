/* ==========================================================================
   行事予定 — events/{自動ID}  { date, title, note }
   ホームの「今後の予定」に、今日以降の予定が近い順に最大6件表示されます。
   ========================================================================== */
ADMIN.register({
  id: 'events',
  label: '📅 行事予定',
  init(el, A) {
    const { fs, db, esc } = A;
    let items = [];
    let editing = null;

    el.innerHTML = `
      <div class="a-cols">
        <form class="a-card js-form">
          <h2 class="js-form-title">予定を登録</h2>
          <p class="a-card__desc">ホームページのトップ「今後の予定」に、今日以降の予定が近い順に表示されます（過ぎた予定は自動で非表示）。<br>例）聖餐式、月例会、クリスマス礼拝、聖会、バザーなど</p>
          <div class="a-field">
            <label for="eDate">日付 <em>必須</em></label>
            <input id="eDate" type="date" required>
          </div>
          <div class="a-field">
            <label for="eTitle">内容 <em>必須</em></label>
            <input id="eTitle" type="text" maxlength="60" placeholder="例）聖日礼拝・聖餐式">
          </div>
          <div class="a-field">
            <label for="eNote">補足（任意）</label>
            <input id="eNote" type="text" maxlength="80" placeholder="例）礼拝後にカフェ・月例会があります">
          </div>
          <div class="a-actions">
            <button type="submit" class="c-btn c-btn--navy js-save">登録する</button>
            <button type="button" class="c-btn c-btn--outline js-cancel" hidden>編集をやめる</button>
          </div>
        </form>

        <div class="a-card">
          <h2>登録済みの予定</h2>
          <p class="a-card__desc">薄く表示されているのは終了した予定です（ホームページには出ません）。</p>
          <div class="a-list js-list"><p class="a-empty">読み込み中…</p></div>
        </div>
      </div>`;

    const $ = (s) => el.querySelector(s);

    const resetForm = () => {
      editing = null;
      $('.js-form').reset();
      $('.js-form-title').textContent = '予定を登録';
      $('.js-save').textContent = '登録する';
      $('.js-cancel').hidden = true;
      render();
    };
    $('.js-cancel').onclick = resetForm;

    async function load() {
      const snap = await fs.getDocs(fs.query(fs.collection(db, 'events'), fs.orderBy('date', 'desc'), fs.limit(60)));
      items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      render();
    }

    function render() {
      const list = $('.js-list');
      if (!items.length) { list.innerHTML = '<p class="a-empty">まだ予定がありません。<br>登録するまでは、これまでの予定（config.js）が表示されます。</p>'; return; }
      const today = A.today();
      list.innerHTML = items.map((e) => `
        <div class="a-item${e.date < today ? ' is-past' : ''}${editing === e.id ? ' is-editing' : ''}">
          <div class="a-item__body">
            <p class="a-item__title">${A.fmtDate(e.date)}　${esc(e.title || '')}</p>
            ${e.note ? `<p class="a-item__meta">${esc(e.note)}</p>` : ''}
          </div>
          <div class="a-item__btns">
            <button type="button" class="c-btn c-btn--outline c-btn--sm" data-edit="${e.id}">編集</button>
            <button type="button" class="c-btn c-btn--outline c-btn--sm" data-copy="${e.id}">複製</button>
            <button type="button" class="c-btn c-btn--danger c-btn--sm" data-del="${e.id}">削除</button>
          </div>
        </div>`).join('');
    }

    const fill = (e) => { $('#eDate').value = e.date || ''; $('#eTitle').value = e.title || ''; $('#eNote').value = e.note || ''; };

    $('.js-list').addEventListener('click', async (ev) => {
      const ds = (ev.target.closest('[data-edit],[data-copy],[data-del]') || {}).dataset || {};
      const e = items.find((x) => x.id === (ds.edit || ds.copy || ds.del));
      if (!e) return;
      if (ds.edit) {
        editing = e.id; fill(e);
        $('.js-form-title').textContent = `${A.fmtDate(e.date)} を編集`;
        $('.js-save').textContent = '更新する';
        $('.js-cancel').hidden = false;
        render(); el.scrollIntoView({ behavior: 'smooth' });
      } else if (ds.copy) {
        resetForm(); fill({ ...e, date: '' });
        A.toast('内容をコピーしました。日付を入れて登録してください');
        $('#eDate').focus();
      } else if (ds.del) {
        if (!confirm(`${A.fmtDate(e.date)}「${e.title}」を削除しますか？`)) return;
        try { await fs.deleteDoc(fs.doc(db, 'events', e.id)); A.toast('削除しました'); if (editing === e.id) resetForm(); load(); } catch (err) { A.fail(err); }
      }
    });

    $('.js-form').addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const data = { date: $('#eDate').value, title: $('#eTitle').value.trim(), note: $('#eNote').value.trim(), updatedAt: fs.serverTimestamp() };
      if (!data.date || !data.title) return A.toast('日付と内容を入力してください', true);
      const btn = $('.js-save'); btn.disabled = true;
      try {
        if (editing) await fs.setDoc(fs.doc(db, 'events', editing), data, { merge: true });
        else await fs.addDoc(fs.collection(db, 'events'), data);
        A.toast(editing ? '更新しました' : '登録しました');
        resetForm(); load();
      } catch (err) { A.fail(err); } finally { btn.disabled = false; }
    });

    load().catch(A.fail);
  },
});
