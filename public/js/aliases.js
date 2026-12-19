/* Shared by the registration form, Arcade rooms and the Node server. */
const PCAliases = (() => {
  const normalize = name => typeof name==='string' ? name.normalize('NFC') : '';
  const key = name => normalize(name).toLowerCase();
  const valid = name => /^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ]{3,12}$/.test(normalize(name));
  const reserved = name => key(name).normalize('NFD').replace(/[\u0300-\u036f]/g,'')==='alejoo';
  const letters = name => normalize(name).replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑüÜ]/g,'');
  const rule = 'Usa de 3 a 12 letras, sin espacios, números ni símbolos.';
  return {normalize,key,valid,reserved,letters,rule};
})();
if(typeof module!=='undefined' && module.exports)module.exports=PCAliases;
