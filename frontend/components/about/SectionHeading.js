export default function SectionHeading({ title, lead }) {
  return (
    <header data-reveal
      className="mb-10 tablet:mb-14">
      <h2 className="font-display text-3xl tablet:text-4xl laptop:text-5xl font-semibold text-bone tracking-display leading-[1.05] text-balance">
        {title}
      </h2>

      {lead && (
        <p className="mt-5 max-w-2xl text-base tablet:text-lg text-bone/55 leading-relaxed text-pretty">
          {lead}
        </p>
      )}
    </header>
  );
}
