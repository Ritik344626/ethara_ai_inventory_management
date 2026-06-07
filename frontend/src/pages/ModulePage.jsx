import Icon from "../components/Icon";

function ModulePage({ eyebrow, title, description }) {
  return (
    <>
      <section className="page-heading">
        <div>
          <span className="eyebrow">{eyebrow}</span>
          <h1>{title}</h1>
          <p>{description}</p>
        </div>
        <button className="button button--primary" type="button">
          <Icon name="plus" size={18} />
          Add {title.slice(0, -1).toLowerCase()}
        </button>
      </section>

      <article className="panel">
        <div className="empty-state empty-state--large">
          <span className="empty-state__icon">
            <Icon name={title.toLowerCase()} size={30} />
          </span>
          <h2>{title} module is ready</h2>
          <p>The base interface is prepared for CRUD forms and API integration.</p>
        </div>
      </article>
    </>
  );
}

export default ModulePage;
