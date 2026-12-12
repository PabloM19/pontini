// Render navigation and JSON-LD from the same route hierarchy.
const labels = {
  index: ['Home','Home'], azienda: ['L’azienda','Company'], chi: ['Chi siamo','About us'],
  tecnologie: ['Tecnologie adottate','Technology'], 'eco-investimenti': ['ECO investimenti','Environmental investments'],
  team: ['Il team','Our team'], contatti: ['Contatti','Contact'], capolavoro: ['Capolavoro!','Capolavoro!'],
  prodotti: ['Prodotti','Products'], 'piante-verdi': ['Piante verdi','Green plants'], 'piante-da-fiore': ['Piante da fiore','Flowering plants'],
  featured: ['Prodotti Featured','Featured products'], speciale: ['Collezione Speciale','Special collection'],
  servizi: ['Per chi lavoriamo','Who we serve'], 'vivai-produttori': ['Vivai produttori','Growers'],
  grossisti: ['Grossisti e distributori','Wholesalers and distributors'], 'garden-center': ['Garden center','Garden centres'],
  ortensia: ['Ortensia','Hydrangea']
};
const parents = {
  tecnologie:'chi', 'eco-investimenti':'chi', team:'chi',
  pothos:'featured', ortensia:'featured', anthurium:'featured', dipladenia:'speciale', monstera:'speciale', phalaenopsis:'speciale',
  featured:'prodotti', speciale:'prodotti', 'piante-verdi':'prodotti','piante-da-fiore':'prodotti',
  grossisti:'servizi', 'garden-center':'servizi', 'vivai-produttori':'servizi'
};
const routes = {chi:'azienda.html',servizi:'index.html#servizi',featured:'prodotti.html#prodotti-featured',speciale:'prodotti.html#collezione-speciale'};
export function breadcrumbs(file, html) {
  const slug = file.replace(/\.html$/,'');
  if (slug === 'index') return html;
  const en = /<html lang="en\b/.test(html);
  const items = [slug];
  while (parents[items[0]]) items.unshift(parents[items[0]]);
  items.unshift('index');
  const base = en ? 'https://pontini.vercel.app/en/' : 'https://pontini.vercel.app/';
  const list = [];
  const links = items.map((key,i) => {
    const name = labels[key]?.[Number(en)] ?? key.charAt(0).toUpperCase()+key.slice(1);
    const href = routes[key] || key + '.html';
    const current = key === slug;
    list.push({'@type':'ListItem',position:i+1,name,...(current ? {} : {item: key === 'index' ? base : base+href})});
    return current ? '<li aria-current="page">'+name+'</li>' : '<li><a href="'+href+'">'+name+'</a></li>';
  });
  const data = JSON.stringify({'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:list});
  const schema = '<script type="application/ld+json">'+data+'</script>';
  const beforeHero = /<section class="(?:hero catalog-hero|cap-brand-hero)/.test(html);
  const nav = '<nav class="breadcrumbs '+(beforeHero?'container breadcrumbs-top':'breadcrumbs-inline')+'" aria-label="'+(en?'Breadcrumb':'Percorso di navigazione')+'"><ol>'+links.join('')+'</ol></nav>';
  const pattern = /<nav class="breadcrumbs [^"]+"[^>]*>[\s\S]*?<\/nav>/;
  if (!pattern.test(html)) throw new Error('Missing breadcrumb slot in '+file);
  html = html.replace(/<script type="application\/ld\+json">[^<]*<\/script>/,schema);
  if (!beforeHero) return html.replace(pattern,nav);
  return html.replace(pattern,'').replace('<main id="contenuto">','<main id="contenuto">'+nav);
}
