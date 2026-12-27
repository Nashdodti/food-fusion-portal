import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Layout } from "@/components/Layout";
import { Message } from "@/components/Message";
import { usePageTitle } from "@/hooks/use-page-title";

const NotFound = () => {
  usePageTitle("Page not found");
  return (
    <Layout>
      <Message
        title="This page isn't on the menu"
        dish="cake"
        action={
          <Button asChild size="lg">
            <Link to="/">See all recipes</Link>
          </Button>
        }
      >
        The link may be old or mistyped.
      </Message>
    </Layout>
  );
};

export default NotFound;
