/** The one action of the homepage. `at` names the place, so that placements can be told apart once that is approved: MEASUREMENT.md. */
export const Cta = ({ at }: { at: 'hero' | 'why' | 'end' | 'sticky' | 'top' | 'menu' }) => <a className="btn go" href="/start" data-cta={at}>Block porn on my iPhone <span aria-hidden="true">→</span></a>
