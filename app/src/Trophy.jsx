import { useAssets } from './assets'

// Image de trophée avec infobulle immédiate au survol (nom + saisons).
export default function Trophy({ name, label = name, className }) {
  const { trophies } = useAssets()
  if (!trophies[name]) return null
  return (
    <span className="tip" data-tip={label} tabIndex={0}>
      <img className={className} src={trophies[name]} alt={label} loading="lazy" />
    </span>
  )
}
