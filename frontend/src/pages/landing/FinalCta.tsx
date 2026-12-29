import { Link } from 'react-router-dom';
import { buttonClass } from '../../components/ui/Button';
import { CurveUnderline } from '../../components/ui/CurveUnderline';

export function FinalCta() {
  return (
    <section className="border-t border-line-soft bg-white bg-dots">
      <div className="mx-auto max-w-site px-8 py-[110px] text-center">
        <h2 className="text-[40px] font-medium leading-[1.05] tracking-[-0.045em] text-ink md:text-[72px] md:leading-[1.02] md:tracking-[-0.05em]">
          Meet the right side of <br className="hidden md:block" />
          the table, <CurveUnderline>faster.</CurveUnderline>
        </h2>
        <p className="mx-auto mt-7 max-w-[560px] text-balance text-[19px] leading-[1.6]">
          Create a free account, get verified, and see your first matches today.
        </p>
        <div className="mt-[30px] flex flex-wrap justify-center gap-3">
          <Link to="/register?role=founder" className={buttonClass('primary')}>
            I’m raising funds
          </Link>
          <Link to="/register?role=investor" className={buttonClass('secondary')}>
            I’m an investor
          </Link>
        </div>
      </div>
    </section>
  );
}
