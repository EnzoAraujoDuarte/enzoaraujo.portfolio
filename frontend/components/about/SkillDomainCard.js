import TagLine from '../ui/TagLine';


export default function SkillDomainCard({ domain, index }) {
  return (
    <article data-reveal
      className="group relative flex flex-col h-full pl-6 pr-1 py-1 border-l-2 border-bone/10 hover:border-ember transition-colors duration-500">
      <div className="flex items-center gap-3 flex-wrap">
        <h3 className="font-display text-lg laptop:text-xl font-semibold text-bone leading-snug tracking-title">
          {domain.name}
        </h3>
        {domain.note && (
          <span className="meta">{domain.note}</span>
        )}
      </div>

      <p className="mt-3 text-sm text-bone/55 leading-relaxed mb-5 text-pretty">
        {domain.description}
      </p>

      <TagLine tags={domain.tools} className="mt-auto" />
    </article>
  );
}
