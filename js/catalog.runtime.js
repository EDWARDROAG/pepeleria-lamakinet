/**
 * ======================================================
 * ARCHIVO: catalog.runtime.js
 * UBICACIÓN: associates/papeleria-lamakinet/frontend/js/
 * VERSIÓN: 1.0 — Catálogo contra API del backend independiente
 * ÚLTIMA ACTUALIZACIÓN: 2026-04-01 14:45
 *
 * 🎯 PROPÓSITO:
 * Cargar productos y cupones desde CONFIG.apiBaseUrl sin ES modules
 * (evita dependencias rotas del main.js de plantilla).
 *
 * ======================================================
 * 📋 REGLAS PARA PRODUCCIÓN:
 * ---
 * - Console marcados con // @strip se eliminan en build para cliente
 * - Esta cabecera se elimina en versión para cliente
 *
 * ======================================================
 * 📋 HISTORIAL DE CAMBIOS:
 * ---
 * [1.0] - 2026-04-01 14:45
 * ✅ Versión inicial
 * ======================================================
 */
;(function () {
  var CFG = window.CONFIG || {}
  var base = (CFG.apiBaseUrl || '').replace(/\/$/, '')
  var slug = CFG.associateSlug || 'papeleria-lamakinet'

  function escapeHtml(s) {
    if (s == null) return ''
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
  }

  function formatMoney(n, cur) {
    var x = Number(n)
    if (Number.isNaN(x)) x = 0
    try {
      return new Intl.NumberFormat('es-CO', {
        style: 'currency',
        currency: cur || 'COP',
        maximumFractionDigits: 0
      }).format(x)
    } catch (e) {
      return '$' + Math.round(x).toLocaleString('es-CO')
    }
  }

  function buildUrl(pathAndQuery) {
    if (!base) {
      console.warn('[catalog] apiBaseUrl vacío. En local usa Live Server y define apiBaseUrl en config.js') // @strip
      return pathAndQuery
    }
    var q = pathAndQuery.indexOf('?') >= 0 ? '&' : '?'
    var sep = pathAndQuery.indexOf('associate=') >= 0 ? '' : q + 'associate=' + encodeURIComponent(slug)
    return base + pathAndQuery + sep
  }

  function fetchCatalog(path) {
    return fetch(buildUrl(path), { credentials: 'omit' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status)
      return r.json()
    })
  }

  function productCard(p) {
    var img = p.imageUrl
      ? '<img src="' + escapeHtml(p.imageUrl) + '" alt="">'
      : '<div class="producto-card__ph">Sin imagen</div>'
    return (
      '<article class="producto-card">' +
      img +
      '<h3>' +
      escapeHtml(p.title) +
      '</h3>' +
      '<p class="precio">' +
      formatMoney(p.price, p.currency) +
      '</p>' +
      '<p class="producto-desc">' +
      escapeHtml((p.description || '').slice(0, 120)) +
      '</p>' +
      '</article>'
    )
  }

  function couponCard(c) {
    var img = c.imageUrl
      ? '<img src="' + escapeHtml(c.imageUrl) + '" alt="">'
      : '<div class="bono-card__ph">Promo</div>'
    var exp = c.expirationDate ? new Date(c.expirationDate).toLocaleDateString('es-CO') : ''
    return (
      '<article class="bono-card">' +
      img +
      '<h3>' +
      escapeHtml(c.title) +
      '</h3>' +
      '<p>' +
      escapeHtml((c.description || '').slice(0, 140)) +
      '</p>' +
      '<p class="bono-meta">Vence: ' +
      escapeHtml(exp) +
      ' · Quedan: ' +
      escapeHtml(String(c.remainingCount != null ? c.remainingCount : '—')) +
      '</p>' +
      '</article>'
    )
  }

  function injectCatalogStyles() {
    if (document.getElementById('catalog-runtime-styles')) return
    var s = document.createElement('style')
    s.id = 'catalog-runtime-styles'
    s.textContent =
      '.producto-card__ph,.bono-card__ph{min-height:140px;background:#e8ecf4;display:flex;align-items:center;justify-content:center;color:#666;font-size:13px}' +
      '.producto-card img,.bono-card img{width:100%;height:160px;object-fit:cover;border-radius:8px}' +
      '.bono-card,.producto-card{background:#fff;border-radius:12px;padding:12px;box-shadow:0 4px 14px rgba(0,0,0,.06)}' +
      '.producto-desc,.bono-meta{font-size:13px;color:#666;margin-top:6px}' +
      '.catalog-msg{padding:24px;text-align:center;color:#666}' +
      '.paginacion-btns{display:flex;gap:8px;justify-content:center;margin-top:16px}' +
      '.paginacion-btns button{padding:8px 16px;border-radius:8px;border:1px solid #ddd;background:#fff;cursor:pointer}'
    document.head.appendChild(s)
  }

  function runProductosPage() {
    var container = document.getElementById('productos-container')
    if (!container) return

    var page = 1
    var limit = (CFG.productos && CFG.productos.itemsPorPagina) || 12
    var pagEl = document.getElementById('paginacion')
    var selectCat = document.getElementById('select-categoria')

    function load() {
      container.innerHTML = '<p class="catalog-msg">Cargando…</p>'
      var cat = selectCat && selectCat.value ? '&categoria=' + encodeURIComponent(selectCat.value) : ''
      var path = '/api/public/products?page=' + page + '&limit=' + limit + cat
      fetchCatalog(path)
        .then(function (res) {
          if (!res.success || !Array.isArray(res.data)) throw new Error(CFG.productos && CFG.productos.errorCarga)
          if (res.data.length === 0) {
            container.innerHTML =
              '<p class="catalog-msg">' + escapeHtml((CFG.productos && CFG.productos.mensajeVacio) || 'Sin productos') + '</p>'
          } else {
            container.innerHTML = res.data.map(productCard).join('')
          }
          if (pagEl && res.meta) {
            var pages = res.meta.pages || 1
            pagEl.innerHTML =
              '<div class="paginacion-btns">' +
              '<button type="button" data-p="prev"' +
              (page <= 1 ? ' disabled' : '') +
              '>Anterior</button>' +
              '<span style="line-height:36px">Pág. ' +
              page +
              ' / ' +
              pages +
              '</span>' +
              '<button type="button" data-p="next"' +
              (page >= pages ? ' disabled' : '') +
              '>Siguiente</button></div>'
            pagEl.querySelectorAll('button[data-p]').forEach(function (btn) {
              btn.onclick = function () {
                if (btn.getAttribute('data-p') === 'prev') page = Math.max(1, page - 1)
                else page = page + 1
                load()
              }
            })
          }
        })
        .catch(function () {
          container.innerHTML =
            '<p class="catalog-msg">' + escapeHtml((CFG.productos && CFG.productos.errorCarga) || 'Error al cargar') + '</p>'
        })
    }

    if (selectCat) selectCat.addEventListener('change', function () {
      page = 1
      load()
    })
    var params = new URLSearchParams(window.location.search || '')
    var urlCat = params.get('categoria')
    if (selectCat && urlCat) selectCat.value = urlCat
    load()
  }

  function runBonosPage() {
    var container = document.getElementById('bonos-container')
    if (!container) return
    container.innerHTML = '<p class="catalog-msg">Cargando…</p>'
    fetchCatalog('/api/public/coupons?page=1&limit=24')
      .then(function (res) {
        if (!res.success || !Array.isArray(res.data)) throw new Error('bad')
        if (res.data.length === 0) {
          container.innerHTML =
            '<p class="catalog-msg">' + escapeHtml((CFG.bonos && CFG.bonos.mensajeVacio) || 'Sin promociones') + '</p>'
          return
        }
        container.innerHTML = res.data.map(couponCard).join('')
      })
      .catch(function () {
        container.innerHTML =
          '<p class="catalog-msg">' + escapeHtml((CFG.bonos && CFG.bonos.errorCarga) || 'Error al cargar') + '</p>'
      })
  }

  function runHomePreview() {
    var bonosEl = document.getElementById('bonos-destacados')
    if (bonosEl) {
      bonosEl.innerHTML = '<p class="catalog-msg">Cargando…</p>'
      fetchCatalog('/api/public/coupons?page=1&limit=3')
        .then(function (res) {
          if (res.success && res.data && res.data.length)
            bonosEl.innerHTML = res.data.map(couponCard).join('')
          else bonosEl.innerHTML = '<p class="catalog-msg">Pronto nuevas promociones</p>'
        })
        .catch(function () {
          bonosEl.innerHTML = '<p class="catalog-msg">No se pudieron cargar promociones</p>'
        })
    }

    var grid = document.querySelector('.productos-destacados .productos-grid')
    if (grid) {
      grid.innerHTML = '<p class="catalog-msg">Cargando…</p>'
      fetchCatalog('/api/public/products?page=1&limit=3')
        .then(function (res) {
          if (res.success && res.data && res.data.length) grid.innerHTML = res.data.map(productCard).join('')
          else grid.innerHTML = '<p class="catalog-msg">Catálogo en preparación</p>'
        })
        .catch(function () {
          grid.innerHTML = '<p class="catalog-msg">No se pudieron cargar productos</p>'
        })
    }
  }

  function boot() {
    injectCatalogStyles()
    var path = (window.location.pathname || '').split('/').pop() || ''
    if (path.indexOf('productos') >= 0) runProductosPage()
    else if (path.indexOf('bonos') >= 0) runBonosPage()
    else runHomePreview()
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot)
  else boot()
})()
