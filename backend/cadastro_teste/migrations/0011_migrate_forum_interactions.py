
from django.db import migrations


def migrate_forum_interactions(apps, schema_editor):
    db_alias = schema_editor.connection.alias

    # Modelos antigos
    ForumLike = apps.get_model("cadastro_teste", "ForumLike")
    ForumComment = apps.get_model("cadastro_teste", "ForumComment")
    CommentLike = apps.get_model("cadastro_teste", "CommentLike")

    # Modelos novos
    ContentLike = apps.get_model("cadastro_teste", "ContentLike")
    ContentComment = apps.get_model("cadastro_teste", "ContentComment")

    # ContentTypes
    ContentType = apps.get_model("contenttypes", "ContentType")

    forum_post_type, _ = (
        ContentType.objects.using(db_alias).get_or_create(
            app_label="cadastro_teste",
            model="forumpost",
        )
    )

    comment_type, _ = (
        ContentType.objects.using(db_alias).get_or_create(
            app_label="cadastro_teste",
            model="contentcomment",
        )
    )

    # 1. Copiar comentários e respostas
    old_comments = list(
        ForumComment.objects.using(db_alias).order_by("id")
    )

    new_comments = []

    for old in old_comments:
        new_comments.append(
            ContentComment(
                target_content_type_id=forum_post_type.pk,
                target_object_id=old.post_id,
                author_id=old.author_id,
                parent_id=None,
                content=old.content,
                created_at=old.created_at,
                updated_at=old.updated_at,
            )
        )

    ContentComment.objects.using(db_alias).bulk_create(new_comments)

    # Relacionar IDs antigos aos novos
    comment_id_map = {
        old.pk: new.pk
        for old, new in zip(old_comments, new_comments)
    }

    # 2. Reconstruir a hierarquia das respostas
    for old, new in zip(old_comments, new_comments):
        if old.parent_id is not None:
            new.parent_id = comment_id_map[old.parent_id]

    if new_comments:
        ContentComment.objects.using(db_alias).bulk_update(
            new_comments,
            ["parent"],
        )

    # 3. Copiar curtidas das publicações
    old_post_likes = ForumLike.objects.using(db_alias).all()

    ContentLike.objects.using(db_alias).bulk_create([
        ContentLike(
            user_id=like.user_id,
            target_content_type_id=forum_post_type.pk,
            target_object_id=like.post_id,
            created_at=like.created_at,
        )
        for like in old_post_likes
    ])

    # 4. Copiar curtidas dos comentários e respostas
    old_comment_likes = CommentLike.objects.using(db_alias).all()

    ContentLike.objects.using(db_alias).bulk_create([
        ContentLike(
            user_id=like.user_id,
            target_content_type_id=comment_type.pk,
            target_object_id=comment_id_map[like.comment_id],
            created_at=like.created_at,
        )
        for like in old_comment_likes
    ])


class Migration(migrations.Migration):

    dependencies = [
        ("cadastro_teste", "0010_contentcomment_contentlike"),
    ]

    operations = [
        migrations.RunPython(migrate_forum_interactions),
    ]
